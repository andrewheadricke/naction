import m from 'mithril'

export default {
  view: (vnode)=>{
    return m("header.app-bar text-white shadow-md",
      m("div.max-w-2xl mx-auto px-4 py-4 flex items-center gap-3",
        m("img", {src:"assets/logo.png", height:"48", width:"48"}),
        m("div",
          m("h1.text-xl font-medium", "NactionUI"),
          m("p.text-xs opacity-75 -mt-1", "A nostr remote actioner", m("span.ms-1", "v", appVersion))
        ),
        m("div.inline-block right-10 absolute", m("a", {href:"#", onclick:()=>window.location.reload()}, m("i.fa-solid fa-refresh")))
      )      
    )
  }
}