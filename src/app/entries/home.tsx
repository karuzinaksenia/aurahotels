import { application } from './runtime'
import { HomePage } from '../../features/home/HomePage'

export { mount, unmount } from './runtime'
export default application({ HomePage })
