# Naction

A Nostr based remote actioner toolset.

### Description

This toolset consists of 3 separate components.  

1. **webui** - A Typescript/Javascript web based SPA. This is the user interface and can be self hosted, bundled into the relay or built into an Android app.

2. **relay** - A minimalist Khatru based relay written in Go that listens for ephemeral action events and triggers actions on local machine. Currently it accepts all events from authorized users but non ephemeral events are only stored in memory. Restart the relay, the events are gone.

3. **android** - An Android wrapper to convert the above webui into a standalone Android app.

### Building

```
cd webui
npm i
npx vite build

cd ../relay
go build

cd ../android
./build.sh
```

### config.json

The relay requires a config.json that defines the actions that can be taken. You also can set the authorized users. Check config-example.json

### Notes

Each action is signed as a new event, if you fire off too many too quickly the `created_at` may not have incremented and the relay will reject the event. Basically one new event per second is the fastest all authorized users can publish.

### Why?

I needed the ability to execute tasks on a remote machine but only from authorized users. I could implement my own password or crypto for this but thought why not use existing Nostr tools and standards. So you can use your Nostr browser extension, Amber signer or custom nsec.