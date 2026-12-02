import common from './common.json'
import home from './home.json'
import about from './about.json'
import catalog from './catalog.json'
import content from './content.json'
import staticPages from './static.json'
import tools from './tools.json'
import commerce from './commerce.json'

export default {
  Common: common,
  Home: home,
  About: about,
  Catalog: catalog,
  Content: content,
  Static: staticPages,
  Tools: tools,
  Commerce: commerce,
} satisfies typeof import('../en').default
