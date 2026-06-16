import m from 'mithril'
import AppState from './appstate'

export default {
  view: (vnode) => {
    return m("div.max-w-2xl mx-auto px-4 py-4 pb-18",
      m("div.material-card bg-white rounded-2xl p-6 mb-4 relative",        
        (()=>{
          if (!AppState.hasLoginType()) {
            return "No account set up"
          } else if (AppState.getLoginType() == "extension") {
            return m("div",
              m("div.absolute end-5 top-10 cursor-pointer", {onclick:()=>{AppState.removeAccount();m.redraw()}}, m("i.fa-solid fa-trash")),
              m("div.font-bold", "Extension"),
              m("div.break-all me-7", AppState.npub)
            )
          } else if (AppState.getLoginType() == "amber") {
            return m("div",
              m("div.absolute end-5 top-10 cursor-pointer", {onclick:()=>{AppState.removeAccount();m.redraw()}}, m("i.fa-solid fa-trash")),
              m("div.font-bold", "Amber"),
              m("div.break-all me-7", AppState.npub)
            )
          } else if (AppState.getLoginType() == "nsec") {
            return m("div",
              m("div.absolute end-5 top-10 cursor-pointer", {onclick:()=>{AppState.removeAccount();m.redraw()}}, m("i.fa-solid fa-trash")),
              m("div.font-bold", "Nsec"),
              m("div.break-all me-7", AppState.npub)
            )
          }
        })()
      )
    )
  }
}