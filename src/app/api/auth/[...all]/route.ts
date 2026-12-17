import { handleAuthRequest } from '@/modules/identity/auth-routes'
import { handle } from '@/platform/http'

const route = (request: Request) => handle(() => handleAuthRequest(request))

export { route as GET, route as POST }
