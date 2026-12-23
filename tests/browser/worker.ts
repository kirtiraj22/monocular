import { createLocalExecutor } from '../../src/core/execute'
import { createRegistry } from '../../src/core/registry'
import { providers } from '../../src/engines/providers'
import { createMediaService } from '../../src/engines/service'
import { attachHost } from '../../src/workers/host'
import { resize } from './fixture'

attachHost(self, createRegistry([resize]), createLocalExecutor(createMediaService(providers)))
