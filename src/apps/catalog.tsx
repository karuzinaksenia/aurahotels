import { application } from './runtime'
import { CatalogPage } from '../pages/catalog/CatalogPage'

export { mount, unmount } from './runtime'
export default application({ CatalogPage })
