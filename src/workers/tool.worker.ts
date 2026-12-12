import { createLocalExecutor } from '../core/execute'
import { createRegistry } from '../core/registry'
import { providers } from '../engines/providers'
import { createMediaService } from '../engines/service'
import { definitions } from '../tools'
import { attachHost } from './host'

attachHost(self, createRegistry(definitions), createLocalExecutor(createMediaService(providers)))
