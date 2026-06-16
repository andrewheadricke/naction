import m from 'mithril'
import AppState from './appstate'

export default {
  view: (vnode) => {
    return m("div.max-w-2xl mx-auto px-4 py-4 pb-18",
      (()=>{
        if (AppState.hasRelay()) {
          return m("div.material-card bg-white rounded-2xl p-6 mb-4 relative",
            m("div.absolute end-5 top-7 cursor-pointer", {onclick:()=>{AppState.removeRelay();m.redraw()}}, m("i.fa-solid fa-trash")),
            m("i.fa-solid fa-server me-2"), AppState.myRelay!.url        
          )
        } else {
          return m("div.material-card bg-white rounded-2xl p-6 mb-4", "No Relays")
        }
      })()      
    )
  }
}