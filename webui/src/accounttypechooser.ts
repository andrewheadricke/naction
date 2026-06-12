import m from 'mithril'
import AppState from './appstate'
import { generateSecretKey, nip19 } from 'nostr-tools'

let handleClick = function(vnode: any, loginType: string) {
  vnode.state.nsecSelected = false
  if (loginType == "extension" && !vnode.state.extensionDisabled) {
    AppState.setLoginType("extension")
  } else if (loginType == "amber" && !vnode.state.amberDisabled) {
    AppState.setLoginType("amber")
  } else if (loginType == "nsec") {
    vnode.state.nsecSelected = true
  }
}

let nsecLoginClick = function(vnode) {
  AppState.setLoginType("nsec", vnode.state.nsec)
  .then(()=>{
    m.redraw()
  })
}

let nsecNewClick = function(vnode) {
  let privKeyBytes = generateSecretKey()
  let nsec = nip19.nsecEncode(privKeyBytes)
  AppState.setLoginType("nsec", nsec)
  .then(()=>{
    m.redraw()
  })
}

export default {
  oninit: (vnode)=>{
    vnode.state.extensionDisabled = false    
    if (globalThis.nostr == null) {
      vnode.state.extensionDisabled = true
    }

    vnode.state.amberDisabled = false
    if (globalThis.AndroidBridge == null) {
      vnode.state.amberDisabled = true
    }

    vnode.state.nsecSelected = false
    vnode.state.nsec = ""

    window.addEventListener("load", async (event) => {
      m.redraw()
    })
  },
  onbeforeupdate: (vnode)=>{
    if (globalThis.nostr == null) {
      vnode.state.extensionDisabled = true
    } else {
      vnode.state.extensionDisabled = false
    }
  },
  view: (vnode) => {
    return m("div.material-card bg-white rounded-2xl p-6 mb-4",
      m("div.flex items-center gap-2 mb-4",
        m("i.fa-solid fa-user text-blue-600"),
        m("h2.font-medium text-lg text-gray-800","Login method")
      ),
      m("div.space-y-2",
        m("div.mb-2",
          m("input.me-2", {type:"radio", name:"loginTypeChooser", value:"extension", disabled: vnode.state.extensionDisabled, onclick: handleClick.bind(null, vnode, "extension")}),
          m("label", {onclick: (e) => {
            handleClick(vnode, "extension")
            e.target.previousSibling.checked = true
          }}, "Extension")
        ),
        m("div.mb-2",
          m("input.me-2", {type:"radio", name:"loginTypeChooser", value:"amber", disabled: vnode.state.amberDisabled, onclick: handleClick.bind(null, vnode, "amber")}),
          m("label", {onclick: (e)=>{
            handleClick(vnode, "amber")
            e.target.previousSibling.checked = true
          }}, "Amber")
        ),
        m("div",
          m("input.me-2", {type:"radio", name:"loginTypeChooser", value:"nsec", onclick: handleClick.bind(null, vnode, "nsec")}),
          m("label", {onclick: (e)=>{
            e.target.previousSibling.checked = true            
            handleClick(vnode, "nsec")
          }}, "Nsec")
        ),
        (()=>{
          if (vnode.state.nsecSelected) {
            return m("div", 
              m("div.w-full flex mb-2",
                m("input.px-4 py-3 flex-1 bg-gray-50 border border-gray-200 rounded-r-none rounded-2xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all text-sm", {type: "text", value: vnode.state.nsec, oninput: (e)=>vnode.state.nsec = e.target.value}),
                m("button.px-2 md:px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-l-none rounded-2xl items-center gap-2 transition-colors", {onclick: nsecLoginClick.bind(null, vnode)}, "Login")
              ),
              m("div", m("span.me-2", "or"), m("button.px-2 md:px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-2xl items-center gap-2 transition-colors", {onclick: nsecNewClick.bind(null, vnode)}, "Generate new"))
            )
          }            
        })()
      )
    )
  }
}