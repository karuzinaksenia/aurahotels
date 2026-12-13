import { application } from './runtime'
import { HomePage } from '../pages/home/HomePage'

export { mount, unmount } from './runtime'
export default application({ HomePage })
