import { NostrEvent, Relay, VerifiedEvent, nip42, nip19, getPublicKey, verifyEvent, finalizeEvent, EventTemplate } from "nostr-tools"
import m from 'mithril'
import { DecodedNpub } from "nostr-tools/nip19"

let _myRelay: Relay | null
let loginType: string | null // extension, amber, nsec
let accountPrivateKey: Uint8Array
let accountPublicKey: string
let accountNpub: string
let signer: {
  signEvent: (EventTemplate) => Promise<VerifiedEvent>
}
let amberPkgName: string = ""

let actionOptions: Array<Array<string>> = []
let waitingForOptions: boolean
let fetchOptionsError: string = ""
let pinCode: string
let onNoticeCallbacks: Map<string ,(string)=>void> = new Map()
let _currentPage = "home"

// handle app coming out of background on android
document.addEventListener('visibilitychange', (e) => {
  m.redraw()
  if (document.visibilityState == "visible" && _myRelay != null && _myRelay.connected == false) {
    _myRelay.connect()
    .then(()=>{
      m.redraw()
    })
  }
})

let init = function(){
  let relayString = localStorage.getItem("relay")
  if (relayString != null) {
    setupRelay(relayString)
  }

  // set up amber callback
  globalThis.amberPublicKey = (pubkey: string, pkgName: string) => {
    console.log('webview got pubkey ', pubkey, pkgName)
    loginType = "amber"
    amberPkgName = pkgName
    localStorage.setItem("amberPkgName", amberPkgName)
    accountPublicKey = pubkey
    localStorage.setItem("loginType", loginType)
    accountNpub = nip19.npubEncode(pubkey)
    localStorage.setItem("npub", accountNpub)    

    signer = initAmberSigner()
    m.redraw()

    _myRelay!.connect()
    .then(()=>{
      m.redraw()
    })
  }

  loginType = localStorage.getItem("loginType")
  if (loginType != null) {
    if (loginType == "extension") {      
      window.addEventListener("load", async (event) => {
        let pk = await globalThis.nostr.getPublicKey()
        accountNpub = nip19.npubEncode(pk)
        signer = globalThis.nostr
        if (this.hasRelay()) {
          _myRelay!.connect()
        }
        m.redraw()
      })
    } else if (loginType == "amber") {
      accountNpub = localStorage.getItem("npub")!
      amberPkgName = localStorage.getItem("amberPkgName")!
      let decodedNpub = nip19.decode(accountNpub) as DecodedNpub
      accountPublicKey = decodedNpub.data
      signer = initAmberSigner()
      if (_myRelay != null) {
        _myRelay.connect()
      }
    } else if (loginType == "nsec") {
      let nsecString = localStorage.getItem("nsec")
      let decodedKey = nip19.decode(nsecString!)
      accountPrivateKey = decodedKey.data as Uint8Array
      let pubkey = getPublicKey(accountPrivateKey)
      accountNpub = nip19.npubEncode(pubkey)
      signer = {signEvent: (evt)=>{
        return new Promise((resolve, reject)=>{          
          let ve: VerifiedEvent = finalizeEvent(evt, accountPrivateKey)
          resolve(ve)
        })
      }}
      if (_myRelay != null) {
        _myRelay.connect()
      }
    } else {
      loginType = null
      throw 'unknown account type'
    }    
  }  
}

function initAmberSigner(): {signEvent: (EventTemplate) => Promise<VerifiedEvent>} {
  return {signEvent: (evt)=>{
    console.log('js signEvent requested')
    return new Promise((resolve, reject)=>{          
      // call amber sign method
      globalThis.amberSignedEvent = (signedEventString)=>{
        //console.log('got signed event back', signedEventString)
        let evt: VerifiedEvent = JSON.parse(signedEventString)
        //console.log(evt)
        globalThis.amberSignedEvent = null
        resolve(evt)
      }
      globalThis.AndroidBridge.signEvent(JSON.stringify(evt), accountPublicKey, amberPkgName)
    })
  }}
}

function setupRelay(relayUrl: string) {
  _myRelay = new Relay(relayUrl)
  _myRelay.onclose = () => {
    m.redraw()
  }
  _myRelay.onauth = async (authEvent): Promise<VerifiedEvent> => {

    let relay, challenge: string = ""
    for (let a = 0; a < authEvent.tags.length; a++) {
      if (authEvent.tags[a][0] == "relay") {
        relay = authEvent.tags[a][1]
      } else if (authEvent.tags[a][0] == "challenge") {
        challenge = authEvent.tags[a][1]
      }
    }
    let evt = nip42.makeAuthEvent(relay, challenge)
    let ve: VerifiedEvent = await signer.signEvent(evt)
    //console.log("on auth, signed event received", ve)

    let authCompleteTimer = setInterval(()=>{
      let tmpRelay: any = _myRelay as any
      if (tmpRelay.authPromise != null) {
        clearTimeout(authCompleteTimer)
        tmpRelay.authPromise.then(()=>{
          console.log("auth complete")
          //console.log(_myRelay)
          waitingForOptions = true
          fetchOptionsFromRelay()
          m.redraw()
        })
      }
    }, 1000)

    return ve
  }

  _myRelay.onnotice = async (notice)=>{
    //console.log(notice)
    if (waitingForOptions) {
      let items = JSON.parse(notice)
      actionOptions = items
      waitingForOptions = false
    } else {
      //console.log("NOTICE:", notice)
      let eventIdPrefix = notice.substring(0,6)
      let cb = onNoticeCallbacks.get(eventIdPrefix)
      onNoticeCallbacks.delete(eventIdPrefix)
      if (cb != null) {
        cb(notice.substring(7))
      }
    }
    m.redraw()
  }
}

let hasOptions = function() {
  return actionOptions.length > 0
}

let setMyRelay = function(relayUrl: string) {
  _myRelay = new Relay(relayUrl, {enableReconnect: true})
  localStorage.setItem("relay", relayUrl)
}

let setLoginType = async function(newLoginType: string, nsec?: string) {
  if (newLoginType == "extension") {
    let pk = await globalThis.nostr.getPublicKey()
    accountNpub = nip19.npubEncode(pk)
    
    loginType = newLoginType
    localStorage.setItem("loginType", loginType)
    signer = globalThis.nostr

    _myRelay!.connect()
    .then(()=>{
      m.redraw()
    })
  } else if (newLoginType == "nsec") {

    if (nsec == null || nsec == "") {
      throw 'nsec cannot be empty'
    }

    let e
    try {
      e = nip19.decode(nsec)
    } catch (e) {
      throw "invalid nsec"
    }
    if (e.type == "nsec") {
      accountPrivateKey = e.data
      loginType = newLoginType
      localStorage.setItem("nsec", nsec)
      localStorage.setItem("loginType", loginType)
      let publicKey = getPublicKey(accountPrivateKey)
      accountNpub = nip19.npubEncode(publicKey)

      signer = {signEvent: (evt)=>{
        return new Promise((resolve, reject)=>{          
          let ve: VerifiedEvent = finalizeEvent(evt, accountPrivateKey)
          resolve(ve)
        })
      }}

      _myRelay!.connect()
      .then(()=>{
        m.redraw()
      })
    }

  } else if (newLoginType == "amber") {
    globalThis.AndroidBridge.getPublicKeyFromAmber()
  } else {
    throw 'unknown login type'
  }
}

let fetchOptionsFromRelay = async function() {
  actionOptions = []
  waitingForOptions = true
  let evt = await signer.signEvent({kind: 20001, created_at: Math.round(Date.now() / 1000), tags:[["getoptions"]], content:""})  
  _myRelay!.publish(evt)
  .catch((err)=>{
    fetchOptionsError = err.message
    console.log('caught error', err)
    m.redraw()
  })
}

let createOptionExecuteEvent = async function(optionText: string) {
  return await signer.signEvent({kind: 20001, created_at: Math.round(Date.now() / 1000), tags:[[optionText]], content:""})  
}

let onNotice = function(eventIdPrefix: string, cb: (string)=>void) {
  onNoticeCallbacks.set(eventIdPrefix, cb)
}

let publishEvent = async function(evt: NostrEvent): Promise<string> {
  return _myRelay!.publish(evt)
}

let setCurrentPage = function(page: string) {
  if (page != "home" && page != "relays" && page != "account") {
    throw 'unknown page'
  }
  _currentPage = page  
}

let removeRelay = function() {
  _myRelay!.close()
  _myRelay = null
  localStorage.removeItem("relay")
  actionOptions = []
  fetchOptionsError = ""
}

let removeAccount = function() {
  if (_myRelay != null) {
    _myRelay!.close()
  }
  accountPrivateKey = null
  loginType = null
  accountPublicKey = null
  accountNpub = null
  localStorage.removeItem("loginType")
  localStorage.removeItem("nsec")
  actionOptions = []
  fetchOptionsError = ""
}

export default {
  init,
  hasOptions,
  setMyRelay,
  setLoginType,
  createOptionExecuteEvent,
  publishEvent,
  onNotice,
  setCurrentPage,
  removeRelay,
  removeAccount,
  get actionOptions() { return actionOptions },
  hasRelay: () => _myRelay != null,
  hasLoginType: () => loginType != null,
  get myRelay() { return _myRelay },
  get npub() { return accountNpub },
  get currentPage() { return _currentPage },
  getFetchOptionsError: () => { return fetchOptionsError },
  getLoginType: () => loginType
}