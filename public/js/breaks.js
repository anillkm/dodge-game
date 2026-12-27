// Ad hooks. The game awaits adBreak() at natural pauses only, never during play.
// To add ads later: set ADS_ENABLED in config.js and fill in this function.
import {ADS_ENABLED} from './config.js';
export async function adBreak(placement){if(!ADS_ENABLED)return false;return false}
