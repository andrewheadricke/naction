import m from 'mithril'
import AppState from './appstate'

export default {
  oninit: (vnode)=>{
    if (AppState.npub != null) {
      vnode.state.shortNpub = AppState.npub.substring(0,8) + ":" + AppState.npub.substring(AppState.npub.length-8)
    }
  },
  onbeforeupdate: (vnode)=>{
    if (AppState.npub != null) {
      vnode.state.shortNpub = AppState.npub.substring(0,8) + ":" + AppState.npub.substring(AppState.npub.length-8)
    }
  },
  view: (vnode: any) => {
    return m("div.material-card bg-white rounded-2xl p-6 mb-4",
      m("div.flex items-center gap-2 mb-2",
        m("i.fa-solid fa-plug text-blue-600"),
        m("h2.font-medium text-lg text-gray-800","Connection status")
      ),
      m("div", 
        m("div.inline-block me-2", m("strong", "Relay: "), AppState.myRelay!.url),
        (()=>{
          if (AppState.myRelay!.connected) {
            return m("div.inline-block text-sm p-1 bg-green-50 text-green-500 border-1 border-green-500 rounded", "connected")
          } else {
            return m("div.inline-block text-sm p-1 bg-red-50 text-red-500 border-1 border-red-500 rounded", "disconnected")
          }
        })()
      ),
      m("div.break-all", m("strong", "Authed as: "), vnode.state.shortNpub)
    )
  }
}