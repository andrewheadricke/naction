import '@fortawesome/fontawesome-free/js/fontawesome';
import m from 'mithril';
import topappbar from './topappbar';
import relaychooser from './relaychooser';
import dynamicbuttons from './dynamicbuttons';
import bottomnav from './bottomnav';
import AppState from './appstate';
import accounttypechooser from './accounttypechooser';
import status from './status'
import accounts from './accounts'
import relays from './relays'

AppState.init()

m.mount(document.getElementById("app"), {view:()=>{
  return m("div",
    m(topappbar),
    (()=>{
      if (AppState.currentPage == "home") {
        return m("div.max-w-2xl mx-auto px-4 py-4 pb-18",
          (()=>{
            if (!AppState.hasRelay()) {
              return m(relaychooser)
            } else {
              return m(status)
            }
          })(),
          (()=>{
            if (!AppState.hasLoginType()) {
              return m(accounttypechooser)
            }
          })(),
          (()=>{
            if (AppState.getFetchOptionsError() != "") {
              return m("div.material-card bg-red-400 rounded-2xl p-6 mb-4 border-1 border-red-700",
                m("div.flex items-center gap-2 mb-4",
                  m("i.fa-solid fa-error text-blue-600"),
                  m("h2.font-bold text-lg text-white", AppState.getFetchOptionsError())
                )
              )
            }
          })(),
          m(dynamicbuttons)
        )
      } else if (AppState.currentPage == "relays") {
        return m(relays)
      } else if (AppState.currentPage == "account") {
        return m(accounts)
      }
    })(),
    m(bottomnav)
  )
}})