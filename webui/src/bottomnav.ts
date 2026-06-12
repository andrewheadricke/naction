import m from 'mithril'

export default {
  view: (vnode) => {
    return m("div.fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 max-w-2xl mx-auto",
      m("div.flex items-center justify-around py-2",
        m("button.flex flex-col items-center text-blue-600", {onclick:"switchTab(0)"},
          m("i.fa-solid fa-house text-xl"),
          m("span.text-[11px] mt-1", "Home")
        ),
        m("button.flex flex-col items-center text-gray-500", {onclick:"switchTab(1)"},
          m("i.fa-solid fa-server text-xl"),
          m("span.text-[11px] mt-1", "Relays")
        ),
        m("button.flex flex-col items-center text-gray-500", {onclick:"switchTab(2)"},
          m("i.fa-solid fa-user-gear text-xl"),
          m("span.text-[11px] mt-1", "Account")
        )
      )
    )    
  }
}