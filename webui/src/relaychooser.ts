import m from 'mithril'
import AppState from './appstate'

export default {
  oninit: (vnode: any)=>{
    vnode.state.relayString = ""
    Object.seal(vnode.state)

    if (window.location.host == "android_asset") {
      vnode.state.relayString = "ws://localhost:3334"
    } else if (window.location.protocol == "http:") {
      vnode.state.relayString = "ws://" + window.location.host
    } else {
      vnode.state.relayString = "wss://" + window.location.host
    }
  },
  view: (vnode: any) => {
    return m("div.material-card bg-white rounded-2xl p-6 mb-4",
      m("div.flex items-center gap-2 mb-4",
        m("i.fa-solid fa-link text-blue-600"),
        m("h2.font-medium text-lg text-gray-800","Relay Connection")
      ),
      m("div.space-y-2",
        m("label.block text-sm font-medium text-gray-600","Relay URL"),
        m("div.flex",
          m("input.flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all text-sm rounded-r-none", {
            id:"relay-input",
            type:"text" ,
            value: vnode.state.relayString,
            oninput: (e)=>vnode.state.relayString=e.target.value}),
          m("button.px-2 py-1 md:px-4 md:py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-2xl flex items-center gap-0 md:gap-2 transition-colors rounded-l-none", {
            onclick: (e)=>AppState.setMyRelay(vnode.state.relayString)},
            m("i.fa-solid fa-plus"),
            m("span","Add")
          )
        )
      )
    )
  }
}