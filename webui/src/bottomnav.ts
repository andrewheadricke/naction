import m from 'mithril'
import AppState from './appstate'

let getButtonColor = function(page: string) {
  if (AppState.currentPage == page) {
    return "text-blue-600"
  } else {
    return "text-gray-500"
  }
}

export default {
  view: (vnode) => {
    return m("div.fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 max-w-2xl mx-auto",
      m("div.flex items-center justify-around py-2",
        m("button.flex flex-col items-center cursor-pointer " + getButtonColor("home"), {onclick:()=>{AppState.setCurrentPage("home");m.redraw();}},
          m("i.fa-solid fa-house text-xl"),
          m("span.text-[11px] mt-1", "Home")
        ),
        m("button.flex flex-col items-center cursor-pointer " + getButtonColor("relays"), {onclick:()=>{AppState.setCurrentPage("relays");m.redraw();}},
          m("i.fa-solid fa-server text-xl"),
          m("span.text-[11px] mt-1", "Relays")
        ),
        m("button.flex flex-col items-center cursor-pointer " + getButtonColor("account"), {onclick:()=>{AppState.setCurrentPage("account");m.redraw();}},
          m("i.fa-solid fa-user-gear text-xl"),
          m("span.text-[11px] mt-1", "Account")
        )
      )
    )    
  }
}