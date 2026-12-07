import type { DemoMode, Fixtures } from '../types'
import { buildBuyers, buildCampaigns, buildCaps, buildLabels, finalizeBuyerData } from './buyers'
import { buildChannels, buildMappings, buildPublishers } from './publishers'
import { buildPingTrees } from './pingTrees'
import { buildLeads } from './leads'
import { buildEngines, EMPTY_ENGINES } from './engines'
import { buildAccessUsers, buildIntegrations, buildSecurityEvents } from './misc'
import { modules, roles, shortcuts, tours } from './static'

function buildPopulated(): Fixtures {
  const buyers = buildBuyers()
  const campaigns = buildCampaigns(buyers)
  const { caps, capOuts } = buildCaps(campaigns)
  const labels = buildLabels()
  const publishers = buildPublishers()
  const channels = buildChannels(publishers)
  finalizeBuyerData(buyers, campaigns, caps, labels, {
    channelLabelIds: channels.map((c) => c.labelIds),
    publisherLabelIds: publishers.map((p) => p.labelIds),
    publisherTagIds: publishers.map((p) => p.tagIds),
  })
  const { leads, liveReserve } = buildLeads(buyers, campaigns, publishers, channels)
  const accessUsers = buildAccessUsers()
  const { integrations, integrationCalls } = buildIntegrations()
  const me = accessUsers[0]
  if (!me) throw new Error('no me')
  return {
    buyers, campaigns, caps, capOuts, publishers, channels,
    channelMappings: buildMappings(channels),
    pingTrees: buildPingTrees(campaigns),
    leads, liveReserve,
    // Production as observed: the 11 leads have no post or postback rows; these lists are empty.
    posts: [],
    pixelEvents: [],
    plDnplLists: [],
    exitOffers: [],
    massPauses: [],
    labels, integrations, integrationCalls,
    accessUsers,
    securityEvents: buildSecurityEvents(accessUsers, leads),
    redirectOpens: [],
    rejectReasons: [], responseTimes: [], postErrors: [],
    engines: buildEngines(leads, buyers),
    roles, modules, tours, shortcuts, me,
  }
}

export const populated: Fixtures = buildPopulated()

/** Every data key present and empty. Config (roles, modules, tours, shortcuts, the signed-in user, integration cards) stays. */
export const empty: Fixtures = {
  buyers: [], campaigns: [], caps: [], capOuts: [], publishers: [], channels: [], channelMappings: [], pingTrees: [],
  leads: [], liveReserve: [], posts: [], pixelEvents: [], plDnplLists: [], exitOffers: [], massPauses: [], labels: [],
  integrations: populated.integrations,
  integrationCalls: [],
  accessUsers: [populated.me],
  securityEvents: [], redirectOpens: [], rejectReasons: [], responseTimes: [], postErrors: [],
  engines: EMPTY_ENGINES,
  roles, modules, tours, shortcuts, me: populated.me,
}

export function getFixtures(mode: DemoMode): Fixtures {
  return mode === 'empty' ? empty : populated
}
