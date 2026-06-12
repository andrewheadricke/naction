package main

import (
	"os"
  "fmt"
  "iter"
	"time"
	"strings"
  "context"
	"os/exec"
  "net/http"
	"encoding/json"
  "fiatjaf.com/nostr"
	"fiatjaf.com/nostr/nip19"
  "fiatjaf.com/nostr/khatru"
)

type Config struct {
	RelayPrivateKey string
	RelayName string
	RelayDescription string
	AuthorizedAccounts []string
	ActionPath string
	ActionArguments []string
	ActionOptions [][]string
}

var config Config
var lastCreatedAt uint64

func main() {

	data, err := os.ReadFile("config.json")
	if err != nil {
		panic(err)
	}

	if err := json.Unmarshal(data, &config); err != nil {
		panic(err)
	}

	for idx, acctString := range config.AuthorizedAccounts {
		if strings.HasPrefix(acctString, "npub") {
			_, pk, err := nip19.Decode(acctString)
			if err != nil {
				continue
			}
			config.AuthorizedAccounts[idx] = pk.(nostr.PubKey).Hex()
		}
	}

  relay := khatru.NewRelay()

	sk, err := nostr.SecretKeyFromHex(config.RelayPrivateKey)
	if err != nil {
		panic(err)
	}

  pk := nostr.GetPublicKey(sk)

  relay.Info.Name = config.RelayName
  relay.Info.PubKey = &pk
  relay.Info.Description = config.RelayDescription
	relay.Info.Software = "nactivate"
	relay.Info.Version = "0.0.1"

	//relay.Info.Limitation.AuthRequired = true

  relay.Negentropy = true

	// you must bring your own storage scheme -- if you want to have any
	store := make(map[nostr.ID]nostr.Event, 120)

	relay.OnConnect = func(ctx context.Context) {
		khatru.RequestAuth(ctx)
	}

	relay.OnEvent = func(ctx context.Context, event nostr.Event) (bool, string) {
		//fmt.Printf("onEvent %+v\n", event)
		authedPk, isAuthed := khatru.GetAuthed(ctx)
		if isAuthed {
			bFound := false
			for _, tmpPubKey := range config.AuthorizedAccounts {
				if authedPk.Hex() == tmpPubKey {
					bFound = true
					break
				}
			}
			if !bFound {
				npub := nip19.EncodeNpub(authedPk)
				fmt.Printf("npub %s not invited\n", npub)
				return true, "account not invited"
			}
		} else {
			return true, "auth-required: private relay"
		}

		if event.Kind == 20001 {
			//check created_at is newer that last & not > +1min
			if uint64(event.CreatedAt) <= lastCreatedAt {
				return true, "created_at too old, or too fast"
			}
			if int64(event.CreatedAt) > time.Now().Add(1 * time.Minute).Unix() {
				return true, "created_at too far in future"
			}

			for _, tag := range event.Tags {
				if tag[0] == "getoptions" {
				//} else if slices.Contains(config.ActionOptions, tag[0]) == false {
				} else if ActionOptionsContains(tag[0]) == false {
					return true, "invalid 20001 action option"
				}
			}
		}

		return false, ""
	}

	relay.PreventBroadcast = func(ws *khatru.WebSocket, filter nostr.Filter, event nostr.Event) bool {
		fmt.Printf("preventBroadcast %+v, %+v %+v\n", ws, filter, event)
		if event.Kind == 20001 {
			return true
		} else {
			return false
		}
	}

	// set up the basic relay functions
	relay.StoreEvent = func(ctx context.Context, event nostr.Event) error {
		//fmt.Printf("storing %+v\n", event)
		store[event.ID] = event
		return nil
	}
	relay.ReplaceEvent = func(ctx context.Context, event nostr.Event) error {
		//fmt.Printf("replace %+v\n", event)
		for _, evt := range store {				
			if evt.PubKey == event.PubKey && evt.Kind == event.Kind {
				delete(store, evt.ID)
				break
			}
		}
		store[event.ID] = event
		return nil
	}

	relay.OnEphemeralEvent = func(ctx context.Context, event nostr.Event) {
		//fmt.Printf("ephemeral %+v\n", event)
		if event.Kind == 20001 {			

			// update lastCreatedAt
			lastCreatedAt = uint64(event.CreatedAt)

			for _, tag := range event.Tags {
				if tag[0] == "getoptions" {
					go func(){
						time.Sleep(50 * time.Millisecond)
						c := khatru.GetConnection(ctx)
						//options := ""
						options, _ := json.Marshal(config.ActionOptions)
						optionsString := strings.ReplaceAll(string(options), "\"", "\\\"")
						notice := fmt.Sprintf("[\"NOTICE\", \"%s\"]", []byte(optionsString))
						c.WriteMessage(1, []byte(notice))
					}()
				} else if ActionOptionsContains(tag[0]) {
					//fmt.Printf("executing %s...\n", tag[0])
					result := ExecuteAction(tag[0])	

					if len(result) > 0 {
						go func(){
							time.Sleep(50 * time.Millisecond)
							c := khatru.GetConnection(ctx)
							result = strings.ReplaceAll(result, "\"", "\\\"")
							result = strings.ReplaceAll(result, "\n", "\\n")
							notice := fmt.Sprintf("[\"NOTICE\", \"%s,%s\"]", event.ID.Hex()[:6], result)
							c.WriteMessage(1, []byte(notice))
						}()
					}
				}
			}
		}
		
	}

	relay.QueryStored = func(ctx context.Context, filter nostr.Filter) iter.Seq[nostr.Event] {
		return func(yield func(nostr.Event) bool) {
			for _, evt := range store {				
				if filter.Matches(evt) {
					//fmt.Printf("yield %+v\n", evt)
					yield(evt)
				}
			}
		}
	}
	relay.DeleteEvent = func(ctx context.Context, id nostr.ID) error {
		delete(store, id)
		return nil
	}

  mux := relay.Router()

	// set up other http handlers
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("content-type", "text/html")
		fmt.Fprintf(w, `<b>welcome</b> to my relay!`)
	})

	// start the server
	fmt.Println("running on :3334")
	http.ListenAndServe("0.0.0.0:3334", relay)
}

func ExecuteAction(actionArgument string) string {
	cmdTuple := config.ActionArguments
	cmdTuple = append(cmdTuple, actionArgument)
	
	cmd := exec.Command(config.ActionPath, cmdTuple...)

	// Run the command and capture stdout
	out, err := cmd.CombinedOutput()
	if err != nil {
		fmt.Printf("Command failed: %v", err)
		return err.Error()
	}

	// Output is returned as a byte slice []byte
	//fmt.Printf(string(out))
	return string(out)
}

func ActionOptionsContains(target string) bool {
	for _, action := range config.ActionOptions {
		if target == action[0] {
			return true
		}
	}
	return false
}