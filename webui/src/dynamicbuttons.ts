import m from 'mithril'
import AppState from './appstate'
import DOMPurify from 'dompurify';

let optionClicked = async function(vnode) {

  clearTimeout(vnode.state.statusIconTimer)

  vnode.state.response = null
  vnode.state.icon = "circle-notch fa-spin"
  vnode.state.status = 1
  m.redraw()

  // delay debugging
  /*await new Promise((resolve, reject)=>{
    setTimeout(()=>{resolve()}, 2000)
  })*/

  let evt = await AppState.createOptionExecuteEvent(vnode.attrs.label)

  AppState.onNotice(evt.id.substring(0,6), (notice)=>{
    //console.log("onNoticeCBid ", notice)
    vnode.state.response = DOMPurify.sanitize(notice)
    vnode.state.response = vnode.state.response.replace(/\n/g, '<br>');
    m.redraw()
  })
  
  AppState.publishEvent(evt)
  .then((result)=>{
    vnode.state.status = 2
    vnode.state.icon = vnode.attrs.icon
    vnode.state.statusIconEl = vnode.state.tickIcon
    vnode.state.statusIconTimer = setTimeout(()=>{
      if (vnode.state.statusIconEl == null) {
        return
      }
      vnode.state.statusIconEl.dom.addEventListener("transitionend", ()=>{
        //vnode.state.status = 0
        vnode.state.statusIconEl = null
      })
      vnode.state.statusIconEl.dom.style.opacity = "0"
    }, 1500)
    
    console.log("btn press result returned:", result)
  })
  .catch((err)=>{
    vnode.state.response = err.message
    vnode.state.statusIconEl = vnode.state.crossIcon
    vnode.state.status = 3
    vnode.state.icon = vnode.attrs.icon
    console.error(err)
  })
  .then(()=>{
    m.redraw()
  })
}


let resultCard = {
  view: (vnode) => {
    if (vnode.attrs.status == 3) {
      return m("div.bg-red-100 border-red-800 border-1 px-2 py-2 rounded rounded-lg text-red-800", vnode.attrs.response)
    } else if (vnode.attrs.status == 2 && vnode.attrs.response != null && vnode.attrs.response.length > 0) {
      return m("div.bg-green-100 border-green-800 border-1 px-2 py-2 rounded rounded-lg text-green-800", m.trust(vnode.attrs.response))
    }
  }
}

let optionButton = {
  oninit: (vnode)=>{
    vnode.state.statusIconTimer = null
    vnode.state.status = 0 // 0 = idle, 1 = waiting for response, 2 = success, 3 = error
    vnode.state.icon = vnode.attrs.icon
    vnode.state.tickIcon = m("i.fa-solid fa-circle-check text-2xl text-green-500 absolute top-8 left-8 transition-opacity duration-1000 ease-out opacity-100")
    vnode.state.crossIcon = m("i.fa-solid fa-circle-xmark text-2xl text-red-500 absolute top-8 left-8 transition-opacity duration-1000 ease-out opacity-100")
    vnode.state.statusIconEl = null
    vnode.state.response = null

    Object.seal(vnode.state)
  },
  view: (vnode)=>{
    return m("button.group w-full bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-200 rounded-3xl py-6 px-4 flex flex-col items-center justify-center transition-all duration-200 active:scale-95 shadow-sm hover:shadow cursor-pointer",
      {onclick: optionClicked.bind(null, vnode)},
      m("div.w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-3 group-active:bg-blue-200 transition-colors relative",
        m(`i.fa-solid fa-${vnode.state.icon} text-2xl text-blue-600`),
        vnode.state.statusIconEl,
      ),
      m("span.font-medium text-gray-800 text-sm text-center", vnode.attrs.label),      
      m(resultCard, {status: vnode.state.status, response: vnode.state.response})
    )
  }
}

export default {
  view: (vnode=>{

    if (AppState.hasOptions() == false) {
      return null
    }

    return m("div",
      m("div.flex items-center justify-between mb-4 px-1",
        m("h2.font-medium text-lg text-gray-800", "Actions")
      ),
      m("div.grid grid-cols-2 sm:grid-cols-3 gap-3",
        AppState.actionOptions.map((option)=>{
          return m(optionButton, {icon: option[1], label: option[0]})
        })
      )
    )
  })
}