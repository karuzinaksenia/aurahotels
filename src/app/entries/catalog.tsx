import { application } from './runtime'
import { CatalogPage } from '../../features/catalog/CatalogPage'

export { mount, unmount } from './runtime'
export default application({ CatalogPage })
