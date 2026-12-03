import { config as loadEnv } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installConsoleTimestamps } from './platform/log.js';
import { fitClientJson } from './platform/jsonBound.js';
import { installYoutubeJsEvaluator } from './youtube/youtubeiEval.js';

installConsoleTimestamps();
installYoutubeJsEvaluator();
process.env.DOTENV_CONFIG_QUIET = 'true';

const __envDir = dirname(fileURLToPath(import.meta.url));
const rootEnv = join(__envDir, '..', '..', '.env');
const serverEnv = join(__envDir, '..', '.env');
if (existsSync(rootEnv)) loadEnv({ path: rootEnv, quiet: true });
else if (existsSync(serverEnv)) loadEnv({ path: serverEnv, quiet: true });
else loadEnv({ quiet: true });

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import helmet from 'helmet';
import type { Request, Response, NextFunction } from 'express';
import { createServer } from 'node:http';
import { createHash, randomBytes, scryptSync } from 'node:crypto';
import { WebSocketServer } from 'ws';
import {
  getHome,
  getHomeMore,
  getExplore,
  exploreSpoken,
  search,
  searchSuggestions,
  getTrack,
  getUpNext,
  getAlbumRadio,
  getArtistRadio,
  getLyrics,
  saveUserLyrics,
  submitLyricsFeedback,
  getArtist,
  getAlbum,
  getPlaylist,
  getArtistSongs,
  getMoodCategory,
  hydrateTracks,
  resetYT,
} from './youtube/yt.js';
import { isWeakTitle } from './youtube/mappers.js';
import { identifyAudio } from './media/identify.js';
import {
  getFullLibrary,
  getLibraryLight,
  listLikedPlaylists,
  toggleLikeTrack,
  toggleLibraryTrack,
  removeLibraryTrack,
  isTrackInLibrary,
  toggleLikePlaylist,
  saveAlbum,
  saveAlbumWithTracks,
  expandLibraryAlbumTracks,
  removeAlbum,
  saveMix,
  removeMix,
  isMixSaved,
  saveArtistWithTracks,
  removeArtist,
  createPlaylist,
  updatePlaylist,
  deletePlaylist,
  addToPlaylist,
  removeFromPlaylist,
  reorderPlaylist,
  addHistory,
  getHistory,
  getTopListened,
  recordEntityPlay,
  getEntityHistory,
  listDownloads,
  markDownloaded,
  listPlaylists,
  playlistIdsContainingTrack,
  repairLibraryTrackMeta,
  scheduleLibraryRepair,
  libraryMembership,
  getLikedTracks,
  getLibraryTasteTracks,
} from './library/library.js';
import {
  recordSearchFeedback,
  listSearchFeedback,
  indexLibraryTracksAsHits,
  type SearchFeedbackKind,
} from './reco/searchHits.js';
import { upsertIndexedTracks } from './library/searchIndex.js';
import { handleStream, handleStreamUrl, handleStreamWarm, downloadTrack, cachePath, resolveStreamUpstream, isStreamUpstreamAllowed, suspendBackgroundDiskWarm, replaceSearchWarm, enqueueListHeadWarm, enqueueNextDiskWarm, isPlaybackHot } from './media/stream.js';
import { speculativePrewarm, fastStartStats, recentPlaybackFailures } from './media/fastStart.js';
import { healTrackForEveryone, streamHealthHubStats } from './media/streamHealthHub.js';
import { streamIncidentStats } from './media/streamIncident.js';
import { userCasesOverview } from './platform/userCases.js';
import { bugsOverview } from './platform/bugSources.js';
import {
  scheduleUserTasteWarm,
  startGlobalTasteWarmScheduler,
  runGlobalTasteWarmOnce,
} from './media/tasteWarmScheduler.js';
import { ensurePlayableQueueAhead } from './media/ensurePlayable.js';
import { libraryHealthStatus, startLibraryHealthScan } from './media/libraryHealth.js';
import {
  startPlayabilitySweep,
  runPlayabilitySweep,
  playabilitySweepStatus,
  triggerOnDemandRecover,
} from './library/playabilitySweep.js';
import {
  startPlaybackDigestScheduler,
  sendPlaybackDigestNow,
  buildPlaybackDigest,
} from './platform/playbackDigest.js';
import {
  startLibraryWarmSweep,
  runLibraryWarmSweepOnce,
  libraryWarmSweepStatus,
} from './media/libraryWarmSweep.js';
import { streamHeadStats } from './media/streamHeadCache.js';
import { youtubeProxyStats } from './youtube/youtubeProxy.js';
import { resolveVisualVideo } from './media/visualResolve.js';
import { importByKind, importByQueryOrUrl, importLocalAudioFile } from './media/import.js';
import { getOwnedUpload } from './media/userUploads.js';
import { handleOfflineStatus, startOfflineCollection } from './library/offline.js';
import { getShuffleHeads, invalidateShuffleHeads } from './library/shuffleHeads.js';
import { getListHeads, rememberVisibleListHeads, warmUserListHeads, warmUserPinnedAndHeard } from './library/listHeads.js';
import { handleImageProxy } from './media/img.js';
import {
  deployInfo,
  getApkJob,
  getApkPath,
  apkPublicInfo,
  apkBetaPublicInfo,
  getBetaApkPath,
  getBuildJob,
  publishApkBuffer,
  startApkBuild,
  startBuild,
  MUSIC_PKG_HUBERA,
} from './platform/admin.js';
import { huberaLegacyStatus, huberaNotice, pingFromRequest } from './platform/huberaLegacy.js';
import { betaOfferBeatsProd, isBetaAccount } from './platform/betaChannel.js';
import {
  allowPublicApkTicket,
  consumeApkTicket,
  issueApkTicket,
  latestLiveApkTicket,
} from './platform/apkTickets.js';
import { listAdminUsers, listWarmCandidates } from './platform/adminUsers.js';
import { loadRuntimeSettings, saveRuntimeSettings, publicMaintenanceStatus } from './platform/runtimeSettings.js';
import {
  deployAdminHints,
  getDeployJob,
  startAdminDeploy,
  type DeployMode,
} from './platform/deployRemote.js';
import {
  clearYoutubeCookieHeader,
  saveYoutubeCookieHeader,
  youtubeCookiesStatus,
} from './youtube/youtubeCookies.js';
import {
  clearStreamOauthTokens,
  getStreamDeviceOauthStatus,
  startStreamDeviceOauth,
  streamOauthConfigured,
} from './youtube/streamAuth.js';
import {
  beginAuthentication,
  beginRegistration,
  deletePasskey,
  finishAuthentication,
  finishRegistration,
  getOrigin,
  getRpID,
  listPasskeys,
} from './auth/passkeys.js';
import {
  approveDeviceLogin,
  claimDeviceLogin,
  getDeviceLogin,
  inviteDeviceLogin,
  pollDeviceLogin,
  startDeviceLogin,
  publicOriginFromRequest,
} from './auth/deviceLogin.js';
import {
  accountRequired,
  authAllowGuest,
  authAllowRegister,
  authConfig,
  authOptional,
  authPrivateMode,
  authRequired,
  issueSession,
  loginGoogle,
  loginLocal,
  loginWithHuberaAccessToken,
  registerLocal,
  requestPasswordReset,
  resetPasswordWithToken,
  sessionCookieOptions,
  signToken,
  syncSeedCredentials,
  verifyToken,
} from './auth/auth.js';
import { rateLimit } from './platform/rateLimit.js';
import {
  addPin,
  addRecoFeedback,
  addSearchHistory,
  followArtist,
  getPrefs,
  listFollows,
  listListenEvents,
  listListenEventsDetailed,
  listenStatsSummary,
  listPins,
  listSearchHistory,
  listWeights,
  mergePins,
  replacePins,
  reorderPins,
  recoAdminStats,
  recordListenEvent,
  removePin,
  removePinByTarget,
  savePrefs,
  saveWeights,
  unfollowArtist,
} from './library/prefs.js';
import {
  exploreReco,
  homeReco,
  radioForUser,
  RADIO_CATEGORIES,
  similarForUser,
  similarForUserFast,
  albumSimilarForUser,
  artistSimilarForUser,
  suggestSearch,
  warmCategoryMixes,
} from './reco/reco.js';
import { MIX_TARGET } from './library/mixCache.js';
import {
  listLyricOffsets,
  resolveLyricSync,
  saveLyricOffset,
} from './library/lyricOffsets.js';
import { sendBatteryOptimizationMail, enrichBatteryReport, type BatteryReportPayload } from './platform/batteryReport.js';
import {
  createEmailToken,
  insertTelemetry,
  listMailOutbox,
  listPlaybackTrace,
  listTelemetry,
  markEmailVerified,
  redeemEmailToken,
  rotateRefreshToken,
  revokeRefreshToken,
  telemetryStats,
} from './platform/platform.js';
import { sendVerificationEmail, getAppEnv, smtpPublicConfig, testSmtp } from './platform/mail.js';
import { postDocsTask } from './platform/docsTask.js';
import {
  disableTotpForUser,
  enableTotpForUser,
  generateTotpSetup,
} from './auth/totp.js';
import './platform/platform.js';
import {
  disconnectYtm,
  getYtmAccountPublic,
  getYtmCredentials,
  saveYtmCookie,
  ytmCookieKeySummary,
} from './youtube/ytm-account.js';
import {
  clearYtmSession,
  getYtmOauthStatus,
  overlayYtmSync,
  startYtmDeviceOauth,
  startYtmSyncJob,
  clearYtmSyncJob,
} from './youtube/ytm-sync.js';
import { findUserByEmail, createUser, publicUser, updateUserProfile, findUserById, isAdminUser } from './library/db.js';
import { detachSocket, getHubPublic, handleSessionMessage, publishPlaybackState, touchHttpDevice, setActiveDeviceHttp, transferPlaybackHttp } from './auth/sessions.js';
import type { Track } from './youtube/types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..', '..');
const PORT = Number(process.env.PORT || 8787);

function p(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return String(v[0] || '');
  return String(v || '');
}

const app = express();
app.set('trust proxy', 1);

const appEnv = process.env.APP_ENV || 'local';
const isProdLike = appEnv === 'production' || appEnv === 'preprod';
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'", "'unsafe-inline'", 'https://accounts.google.com'],
        "style-src": ["'self'", "'unsafe-inline'"],
        "font-src": ["'self'", 'data:'],
        "img-src": ["'self'", 'data:', 'blob:', 'https:'],
        "media-src": ["'self'", 'blob:', 'https:'],
        "connect-src": ["'self'", 'https:', 'wss:', 'ws:'],
        "frame-src": ["'self'", 'https://accounts.google.com'],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    hsts: isProdLike ? { maxAge: 15552000, includeSubDomains: true } : false,
  }),
);

/** CORS : allowlist (APP_URL + CORS_ORIGINS) ; en local, LAN privée OK. */
function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin, curl, apps natives
  const env = process.env.APP_ENV || 'local';
  const allow = new Set(
    [
      ...(process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
      (process.env.APP_URL || '').replace(/\/$/, ''),
      'https://plm.delhomme.ovh',
      'https://ytmusic.delhomme.ovh',
      'https://ytm.delhomme.ovh',
      'https://pue-la-merde.delhomme.ovh',
      'https://peule-la-merde.delhomme.ovh',
      'https://plm.hubera.cloud',
      'https://music.hubera.cloud',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:8787',
      'http://127.0.0.1:8787',
    ].filter(Boolean),
  );
  if (allow.has(origin)) return true;
  if (origin.startsWith('android:apk-key-hash:')) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  // Alias canoniques toujours OK en prod (cookies Domain=.delhomme.ovh)
  if (/^https:\/\/(plm|ytmusic|ytm|pue-la-merde|peule-la-merde)\.delhomme\.ovh$/i.test(origin)) return true;
  if (/^https:\/\/(music|plm)\.hubera\.cloud$/i.test(origin)) return true;
  if (env === 'local' || env === 'development') {
    return /^https?:\/\/(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/i.test(
      origin,
    );
  }
  return false;
}

app.use(
  cors({
    origin(origin, cb) {
      if (isAllowedOrigin(origin)) cb(null, true);
      else cb(null, false);
    },
    credentials: true,
  }),
);

/** Gzip JSON (home/search/library/lyrics…) — jamais les streams audio/img/APK. */
app.use(
  compression({
    threshold: 512,
    level: 4,
    filter(req, res) {
      const url = req.originalUrl || req.url || '';
      if (/^\/api\/stream\/[a-zA-Z0-9_-]{11}(\?|$)/.test(url)) return false;
      if (url.startsWith('/api/img')) return false;
      if (url.includes('/apk')) return false;
      if (url.startsWith('/api/download/') && req.method === 'GET') return false;
      return compression.filter(req, res);
    },
  }),
);

/** Upload APK binaire — avant express.json pour ne pas consommer le flux. */
app.use('/api/admin/apk/upload', express.raw({ type: () => true, limit: '120mb' }));
/** MP3 importé sur le compte utilisateur (binaire audio, pas JSON). */
app.use('/api/import/file', express.raw({ type: () => true, limit: '40mb' }));
app.use(express.json({ limit: '6mb' }));
// Plafonne le JSON renvoyé : Moshi lit tout le corps, un trop gros corps sature le tas 256 Mo.
app.use((req, res, next) => {
  const orig = res.json.bind(res);
  res.json = (body?: unknown) => {
    const fitted = fitClientJson(body);
    if (fitted.clipped) console.warn('[json] bounded', req.path);
    return orig(fitted.body);
  };
  next();
});
app.use(cookieParser());
app.use(authOptional);

const authBurst = rateLimit({ windowMs: 60_000, max: 20 });
const authStrict = rateLimit({ windowMs: 15 * 60_000, max: 40 });

/** Chemins OTA relatifs → URL absolue (évite « no protocol » côté clients naïfs). */
function absolutePublicUrl(pathOrUrl: string | null | undefined, origin: string): string | null {
  const raw = String(pathOrUrl || '').trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = origin.replace(/\/$/, '');
  return raw.startsWith('/') ? `${base}${raw}` : `${base}/${raw}`;
}

/** Notes de version (Compte / Profil) — source : VERSION_NOTES.json à la racine. */
app.get('/api/version', (req, res) => {
  let semver = '';
  try {
    semver = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim();
  } catch {
    /* ignore */
  }
  if (!semver) semver = (process.env.APP_VERSION || '').trim() || '0.0.0';
  const clientVer = String(req.query.clientVersion || '')
    .replace(/^[pbd]\+/, '')
    .trim();
  const clientCode = Number(req.query.clientVersionCode || 0) || 0;
  const clientPkg = String(req.query.clientPackage || req.query.package || '');
  const apk = apkPublicInfo(PORT, clientPkg);
  const apkName = String(apk.versionName || '')
    .replace(/^[pbd]\+/, '')
    .trim();
  const apkCode = Number(apk.versionCode || 0) || 0;
  const cmp = (a: string, b: string) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  // Jamais proposer une APK plus vieille que le téléphone.
  const apkNewerThanPhone =
    Boolean(apk.ready) &&
    apkCode > 0 &&
    (clientCode <= 0 || apkCode >= clientCode) &&
    (!clientVer || cmp(apkName || semver, clientVer) >= 0);
  let advertised = semver;
  if (apkNewerThanPhone && apkName && cmp(apkName, advertised) > 0) advertised = apkName;
  if (clientVer && cmp(clientVer, advertised) > 0) advertised = clientVer;
  const body: Record<string, unknown> = {
    version: advertised,
    appVersion: `p+${advertised}`,
    minVersion: '1.3.0',
    forceUpdate: false,
    mandatory: false,
    channel: 'prod',
    apkAvailable: apkNewerThanPhone && cmp(apkName || semver, clientVer || '0') > 0,
    apkUrl: apkNewerThanPhone
      ? absolutePublicUrl(apk.downloadPath, 'https://music.hubera.cloud')
      : null,
    apkVersion: apkNewerThanPhone ? apk.versionName : null,
    apkVersionCode: apkNewerThanPhone ? apkCode : null,
    webUrl: 'https://music.hubera.cloud',
  };
  const betaUser = isBetaAccount(req.user?.email, process.env.HUBERA_BETA_EMAILS || '');
  const beta = apkBetaPublicInfo();
  const betaCode = Number(beta.versionCode || 0) || 0;
  const betaName = String(beta.versionName || '').replace(/^[pbd]\+/, '').trim();
  if (
    betaUser &&
    betaOfferBeatsProd({
      betaReady: beta.ready,
      betaCode,
      prodCode: apkCode,
      clientCode,
    }) &&
    (!clientVer || !betaName || cmp(betaName, clientVer) >= 0)
  ) {
    body.channel = 'beta';
    body.version = betaName || advertised;
    body.appVersion = `b+${body.version}`;
    body.apkAvailable = cmp(betaName || String(body.version), clientVer || '0') > 0;
    body.apkUrl = absolutePublicUrl(beta.downloadPath, 'https://music.hubera.cloud');
    body.apkVersion = beta.versionName;
    body.apkVersionCode = betaCode;
  }
  res.json(body);
});

app.get('/api/version-notes', (_req, res) => {
  const candidates = [
    join(ROOT, 'VERSION_NOTES.json'),
    join(ROOT, 'web', 'dist', 'version-notes.json'),
    join(ROOT, 'web', 'public', 'version-notes.json'),
    join(ROOT, 'mobile-android', 'app', 'src', 'main', 'assets', 'version-notes.json'),
  ];
  for (const p of candidates) {
    if (!existsSync(p)) continue;
    try {
      const raw = readFileSync(p, 'utf8');
      const data = JSON.parse(raw);
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.json(data);
    } catch (e) {
      console.error('[version-notes] parse', p, e);
    }
  }
  res.status(404).json({ error: 'version-notes missing', versions: [] });
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const ytCookies = youtubeCookiesStatus();
  const ref = process.env.BUILD_REF || 'local';
  let semver = '';
  try {
    semver = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim();
  } catch {
    /* ignore */
  }
  if (!semver) semver = (process.env.APP_VERSION || '').trim();
  if (!semver) semver = process.env.npm_package_version || '0.0.0';
  const channel = ref === 'prod' || process.env.APP_ENV === 'production' ? 'p' : 'd';
  res.json({
    ok: true,
    version: process.env.BUILD_SHA || semver || 'dev',
    appVersion: `${channel}+${semver}`,
    ref,
    ytdlp: existsSync(join(ROOT, 'bin', 'yt-dlp')),
    auth: authConfig(),
    youtubeCookies: {
      configured: ytCookies.configured,
      source: ytCookies.source,
      hint: ytCookies.hint,
    },
    playback: {
      ads: false,
      maxBitrateHintKbps: ytCookies.configured ? 256 : 160,
      note: 'Stream audio direct (yt-dlp / Innertube). Cookies optionnels — pas de YouTube Premium requis.',
      premiumRequired: false,
      compression: 'gzip-json',
      streamHeadCache: streamHeadStats(),
    },
    streamUpstream: resolveStreamUpstream(),
    /** Ops : filet VPS + opt-in relais maison — survivent au recreate si volume + env Portainer OK. */
    streamAuth: {
      serverOauth: streamOauthConfigured(),
      upstreamAllowed: isStreamUpstreamAllowed(),
      // Défaut ON : après relais KO → OAuth/yt-dlp VPS (opt-out STREAM_UPSTREAM_FALLBACK=0)
      upstreamFallback: !(
        process.env.STREAM_UPSTREAM_FALLBACK === '0' ||
        process.env.STREAM_UPSTREAM_FALLBACK === 'false'
      ),
      youtubeProxy: youtubeProxyStats(),
      hint:
        'OAuth TV + ytm_accounts sur volume ytmusic_data. Proxies gratuits (YOUTUBE_HTTP_PROXY_FREE) contre 50x — pas de PC maison. Ne pas Remove volumes ni changer JWT_SECRET.',
    },
    maintenance: publicMaintenanceStatus(),
    canonicalHost: 'music.hubera.cloud',
    aliasHosts: ['plm.delhomme.ovh', 'ytmusic.delhomme.ovh', 'pue-la-merde.delhomme.ovh'],
  });
});

app.get('/api/auth/config', (_req, res) => res.json(authConfig()));
app.get('/api/auth/me', authOptional, (req, res) => {
  if (!req.user || req.user.isGuest) {
    res.json({ user: null });
    return;
  }
  res.json({ user: req.user });
});

app.post('/api/auth/register', authBurst, authStrict, async (req, res) => {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ error: 'email et password requis' });
      return;
    }
    const result = await registerLocal(String(email), String(password), String(name || ''));
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', result.token, opts);
    res.cookie('ytm_refresh', result.refreshToken, { ...opts, httpOnly: true });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/login/hubera-sso', authBurst, authStrict, async (req, res) => {
  try {
    const token = String(req.body?.accessToken || req.body?.access_token || '').trim();
    const result = await loginWithHuberaAccessToken(token, {
      deviceLabel: String(req.body?.deviceLabel || req.headers['user-agent'] || 'android-sso').slice(0, 120),
    });
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', result.token, opts);
    res.cookie('ytm_refresh', result.refreshToken, { ...opts, httpOnly: true });
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/login', authBurst, authStrict, async (req, res) => {
  try {
    const result = await loginLocal(String(req.body?.email || ''), String(req.body?.password || ''), {
      totp: req.body?.totp ? String(req.body.totp) : undefined,
      deviceLabel: String(req.body?.deviceLabel || req.headers['user-agent'] || 'web').slice(0, 120),
    });
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', result.token, opts);
    res.cookie('ytm_refresh', result.refreshToken, { ...opts, httpOnly: true });
    // Préchauffe goûts en fond (ne bloque pas le login)
    if (result.user?.id) scheduleUserTasteWarm(result.user.id, [], { force: true, disk: 24 });
    res.json(result);
  } catch (err) {
    const msg = String((err as Error).message || err);
    if (msg === '2FA_REQUIRED' || (err as any).code === '2FA_REQUIRED') {
      res.status(401).json({ error: '2FA_REQUIRED', needs2fa: true });
      return;
    }
    res.status(401).json({ error: msg });
  }
});

/** Incident client (ex. iOS page noire / login cassé) → mail ops. */
const authIncidentLast = new Map<string, number>();
app.post('/api/client/auth-incident', authBurst, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
    const kind = String(req.body?.kind || 'auth').trim().slice(0, 64);
    const message = String(req.body?.message || 'incident auth').trim().slice(0, 800);
    const ua = String(req.headers['user-agent'] || req.body?.ua || '').slice(0, 240);
    const href = String(req.body?.href || '').slice(0, 240);
    const isIos = /iphone|ipad|ipod|ios/i.test(ua) || !!req.body?.ios;
    const fp = `${kind}|${email}|${message.slice(0, 80)}`;
    const now = Date.now();
    if ((authIncidentLast.get(fp) || 0) + 120_000 > now) {
      res.json({ ok: true, throttled: true });
      return;
    }
    authIncidentLast.set(fp, now);
    const { sendMail, mailBrand } = await import('./platform/mail.js');
    const to =
      process.env.TELEMETRY_ALERT_TO ||
      process.env.ADMIN_EMAILS ||
      process.env.SEED_EMAIL ||
      'paul@delhomme.ovh';
    const brand = mailBrand();
    const subject = `[${brand}] Auth / écran noir${isIos ? ' · iOS' : ''} — ${email || 'anonyme'}`;
    const text =
      `Incident connexion Hubera Music\n` +
      `kind: ${kind}\n` +
      `email: ${email || '(vide)'}\n` +
      `ios: ${isIos}\n` +
      `message: ${message}\n` +
      `href: ${href}\n` +
      `ua: ${ua}\n` +
      `at: ${new Date().toISOString()}\n`;
    await sendMail({
      to,
      subject,
      text,
      html: `<pre style="font-family:ui-monospace,monospace;font-size:13px">${text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')}</pre>`,
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/google', authBurst, authStrict, async (req, res) => {
  try {
    const result = await loginGoogle(
      String(req.body?.credential || req.body?.idToken || ''),
      String(req.body?.deviceLabel || 'google'),
    );
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', result.token, opts);
    res.cookie('ytm_refresh', result.refreshToken, { ...opts, httpOnly: true });
    if (result.user?.id) scheduleUserTasteWarm(result.user.id, [], { force: true, disk: 24 });
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/refresh', authBurst, async (req, res) => {
  try {
    const raw =
      String(req.body?.refreshToken || '') ||
      String((req as any).cookies?.ytm_refresh || '');
    if (!raw) {
      res.status(401).json({ error: 'refresh manquant' });
      return;
    }
    const rotated = rotateRefreshToken(raw, String(req.headers['user-agent'] || '').slice(0, 80));
    if (!rotated) {
      res.status(401).json({ error: 'refresh invalide ou expiré' });
      return;
    }
    const user = findUserById(rotated.userId);
    if (!user) {
      res.status(401).json({ error: 'utilisateur introuvable' });
      return;
    }
    const token = await signToken(user);
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', token, opts);
    res.cookie('ytm_refresh', rotated.token, { ...opts, httpOnly: true });
    scheduleUserTasteWarm(user.id, [], { disk: 8 });
    res.json({ user: publicUser(user), token, refreshToken: rotated.token });
  } catch (err) {
    res.status(401).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const raw = String((req as any).cookies?.ytm_refresh || req.body?.refreshToken || '');
  if (raw) revokeRefreshToken(raw);
  const opts = sessionCookieOptions(req);
  res.clearCookie('ytm_token', { path: opts.path, sameSite: opts.sameSite, secure: opts.secure });
  res.clearCookie('ytm_refresh', { path: opts.path, sameSite: opts.sameSite, secure: opts.secure });
  res.json({ ok: true });
});

app.post('/api/auth/verify-email', async (req, res) => {
  try {
    const token = String(req.body?.token || req.query?.token || '').trim();
    const result = redeemEmailToken(token, 'verify');
    if (!result.ok) {
      const msg =
        result.reason === 'expired'
          ? 'Lien expiré — demande un nouvel email de validation'
          : result.reason === 'missing'
            ? 'Lien invalide — jeton manquant'
            : 'Lien invalide ou déjà remplacé — demande un nouvel email de validation';
      res.status(400).json({ error: msg, reason: result.reason });
      return;
    }
    markEmailVerified(result.userId);
    const user = findUserById(result.userId)!;
    res.json({
      ok: true,
      already: result.already,
      user: publicUser(user),
      message: result.already ? 'Email déjà validé' : 'Email validé',
    });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

/** Demande de reset — toujours 200 neutre (anti-énumération). */
app.post('/api/auth/forgot-password', authBurst, async (req, res) => {
  try {
    const result = await requestPasswordReset(String(req.body?.email || ''));
    res.json(result);
  } catch (err) {
    console.error('forgot-password', err);
    res.json({ ok: true });
  }
});

app.post('/api/auth/reset-password', authBurst, async (req, res) => {
  try {
    const token = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');
    const result = await resetPasswordWithToken(token, password);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

/**
 * Landing email — NE consomme PAS le token (anti SafeLinks / prefetch).
 * Le navigateur / mobile POST ensuite vers /api/auth/verify-email.
 */
app.get('/verify-email', (req, res) => {
  const token = String(req.query.token || '').trim();
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const tokenJs = JSON.stringify(token);

  if (!token) {
    res.status(400).type('html').send(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Lien invalide — Hubera Music</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;background:#030303;color:#fff}
.card{max-width:420px;margin:24px;padding:28px;border-radius:16px;border:1px solid #222;background:#121212}
.err{color:#f87171}a{color:#ff0033}</style></head>
<body><div class="card"><h1 class="err">Lien invalide</h1><p>Aucun jeton dans l’URL.</p>
<p><a href="/">Retour Hubera Music</a></p></div></body></html>`);
    return;
  }

  res.type('html').send(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Validation email — Hubera Music</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
    font-family:system-ui,sans-serif;background:#030303;color:#fff}
  .card{max-width:420px;margin:24px;padding:28px;border-radius:16px;border:1px solid #222;background:#121212;text-align:center}
  h1{margin:0 0 12px;font-size:1.35rem}
  p{color:#aaa;line-height:1.5}
  .ok{color:#34d399} .err{color:#f87171} .muted{color:#888;font-size:13px}
  button{margin-top:16px;background:#ff0033;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-size:15px;cursor:pointer}
  button:disabled{opacity:.5;cursor:default}
  a{color:#ff0033}
</style></head><body><div class="card">
  <h1 id="title">Validation…</h1>
  <p id="msg">Confirmation de ton adresse email.</p>
  <button id="btn" type="button" style="display:none">Valider mon email</button>
  <p class="muted" id="hint"></p>
  <p style="margin-top:20px"><a href="/">Retour Hubera Music</a></p>
</div>
<script>
(function () {
  var token = ${tokenJs};
  var title = document.getElementById('title');
  var msg = document.getElementById('msg');
  var btn = document.getElementById('btn');
  var hint = document.getElementById('hint');
  var once = false;
  function show(ok, t, m) {
    title.className = ok ? 'ok' : 'err';
    title.textContent = t;
    msg.textContent = m;
  }
  async function verify() {
    if (once) return;
    once = true;
    btn.disabled = true;
    try {
      var r = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: token }),
        credentials: 'same-origin'
      });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok) {
        once = false;
        btn.style.display = 'inline-block';
        btn.disabled = false;
        show(false, 'Échec', (j && j.error) ? j.error : ('Erreur HTTP ' + r.status));
        hint.textContent = 'Tu peux réessayer ou demander un nouvel email depuis l’app.';
        return;
      }
      var email = (j.user && j.user.email) ? j.user.email : '';
      show(true, j.already ? 'Déjà validé' : 'Email validé',
        email ? ('Compte ' + email + ' confirmé. Tu peux revenir dans l’app.') : 'Tu peux revenir dans l’app web ou Android.');
      btn.style.display = 'none';
      hint.textContent = '';
    } catch (e) {
      once = false;
      btn.style.display = 'inline-block';
      btn.disabled = false;
      show(false, 'Erreur réseau', String(e && e.message || e));
    }
  }
  btn.addEventListener('click', verify);
  // Auto-POST (pas sur GET) — SafeLinks ne consomme plus le jeton
  verify();
})();
</script></body></html>`);
});

/**
 * Landing reset MDP — NE consomme PAS le token (anti SafeLinks).
 * Formulaire → POST /api/auth/reset-password.
 */
app.get('/reset-password', (req, res) => {
  const token = String(req.query.token || '').trim();
  const tokenJs = JSON.stringify(token);

  if (!token) {
    res.status(400).type('html').send(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Lien invalide — Hubera Music</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;background:#030303;color:#fff}
.card{max-width:420px;margin:24px;padding:28px;border-radius:16px;border:1px solid #222;background:#121212}
.err{color:#f87171}a{color:#ff0033}</style></head>
<body><div class="card"><h1 class="err">Lien invalide</h1><p>Aucun jeton dans l’URL.</p>
<p><a href="/">Retour Hubera Music</a></p></div></body></html>`);
    return;
  }

  res.type('html').send(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Nouveau mot de passe — Hubera Music</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
    font-family:system-ui,sans-serif;background:#030303;color:#fff}
  .card{max-width:420px;margin:24px;padding:28px;border-radius:16px;border:1px solid #222;background:#121212}
  h1{margin:0 0 12px;font-size:1.35rem;text-align:center}
  p{color:#aaa;line-height:1.5;text-align:center}
  .ok{color:#34d399} .err{color:#f87171} .muted{color:#888;font-size:13px}
  label{display:block;margin:12px 0 6px;font-size:13px;color:#bbb;text-align:left}
  input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #333;background:#0a0a0a;color:#fff;font-size:15px}
  button{margin-top:16px;width:100%;background:#ff0033;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-size:15px;cursor:pointer}
  button:disabled{opacity:.5;cursor:default}
  a{color:#ff0033}
</style></head><body><div class="card">
  <h1 id="title">Nouveau mot de passe</h1>
  <p id="msg">Choisis un mot de passe d’au moins 10 caractères.</p>
  <form id="form">
    <label for="pw">Mot de passe</label>
    <input id="pw" type="password" autocomplete="new-password" minlength="10" required />
    <label for="pw2">Confirmation</label>
    <input id="pw2" type="password" autocomplete="new-password" minlength="10" required />
    <button id="btn" type="submit">Enregistrer</button>
  </form>
  <p class="muted" id="hint" style="margin-top:16px"></p>
  <p style="margin-top:20px;text-align:center"><a href="/">Retour Hubera Music</a></p>
</div>
<script>
(function () {
  var token = ${tokenJs};
  var title = document.getElementById('title');
  var msg = document.getElementById('msg');
  var form = document.getElementById('form');
  var btn = document.getElementById('btn');
  var hint = document.getElementById('hint');
  var once = false;
  function show(ok, t, m) {
    title.className = ok ? 'ok' : 'err';
    title.textContent = t;
    msg.textContent = m;
  }
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (once) return;
    var pw = document.getElementById('pw').value;
    var pw2 = document.getElementById('pw2').value;
    if (pw.length < 10) {
      show(false, 'Trop court', 'Au moins 10 caractères.');
      return;
    }
    if (pw !== pw2) {
      show(false, 'Erreur', 'Les deux mots de passe ne correspondent pas.');
      return;
    }
    once = true;
    btn.disabled = true;
    try {
      var r = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: token, password: pw }),
        credentials: 'same-origin'
      });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok) {
        once = false;
        btn.disabled = false;
        show(false, 'Échec', (j && j.error) ? j.error : ('Erreur HTTP ' + r.status));
        hint.textContent = 'Tu peux demander un nouvel email depuis l’écran de connexion.';
        return;
      }
      form.style.display = 'none';
      show(true, 'Mot de passe mis à jour',
        'Tu peux te reconnecter dans l’app web ou Android avec le nouveau mot de passe.');
      hint.textContent = '';
    } catch (err) {
      once = false;
      btn.disabled = false;
      show(false, 'Erreur réseau', String(err && err.message || err));
    }
  });
})();
</script></body></html>`);
});

app.post('/api/auth/resend-verification', authRequired, async (req, res) => {
  try {
    if (req.user?.isGuest) {
      res.status(400).json({ error: 'Compte requis' });
      return;
    }
    if (req.user?.emailVerified) {
      res.json({ ok: true, already: true });
      return;
    }
    const raw = createEmailToken(req.userId!, 'verify');
    await sendVerificationEmail(req.user!.email, req.user!.name, raw);
    const { appUrl } = await import('./platform/mail.js');
    const verifyUrl = `${appUrl()}/verify-email?token=${encodeURIComponent(raw)}`;
    const env = process.env.APP_ENV || 'local';
    res.json({
      ok: true,
      ...(env !== 'production' ? { verifyUrl, verifyToken: raw } : {}),
    });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/2fa/setup', authRequired, (req, res) => {
  try {
    if (req.user?.isGuest) {
      res.status(400).json({ error: 'Compte requis' });
      return;
    }
    const setup = generateTotpSetup(req.user!.email);
    res.json(setup);
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/2fa/enable', authRequired, (req, res) => {
  try {
    enableTotpForUser(req.userId!, String(req.body?.secret || ''), String(req.body?.code || ''));
    const user = findUserById(req.userId!)!;
    res.json({ ok: true, user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/2fa/disable', authRequired, (req, res) => {
  try {
    disableTotpForUser(req.userId!, String(req.body?.code || ''));
    const user = findUserById(req.userId!)!;
    res.json({ ok: true, user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post(
  '/api/telemetry',
  rateLimit({ windowMs: 60_000, max: 80 }),
  authOptional,
  (req, res) => {
  try {
    const b = req.body || {};
    const trunc = (v: unknown, n: number) => {
      const s = v == null ? '' : String(v);
      return s.length > n ? s.slice(0, n) + `\n…[truncated ${s.length - n} chars]` : s;
    };
    let meta = b.meta;
    const metaForAlert = b.meta;
    try {
      const raw = JSON.stringify(meta ?? null);
      // Crashes Android : breadcrumbs + recentLogs peuvent être gros
      if (raw && raw.length > 64_000) {
        meta = {
          truncated: true,
          preview: raw.slice(0, 2_000),
          recentLogs: typeof (meta as any)?.recentLogs === 'string'
            ? trunc((meta as any).recentLogs, 24_000)
            : undefined,
          breadcrumbs: (meta as any)?.breadcrumbs,
        };
      }
    } catch {
      meta = undefined;
    }
    const level = trunc(b.level || 'info', 32);
    const kind = trunc(b.kind || 'client', 64);
    const message = b.message ? trunc(b.message, 8_000) : undefined;
    let stack = b.stack ? trunc(b.stack, 48_000) : undefined;
    // Si pas de stack Throwable : fabriquer un diagnostic depuis meta (logs / breadcrumbs)
    if (!stack) {
      const m = metaForAlert && typeof metaForAlert === 'object' ? (metaForAlert as any) : {};
      const crumbs = Array.isArray(m.breadcrumbs)
        ? m.breadcrumbs.map(String).slice(-40).join('\n')
        : '';
      const logs = typeof m.recentLogs === 'string' ? m.recentLogs.slice(-20_000) : '';
      if (crumbs || logs) {
        stack = trunc(
          [`(pas de Throwable — diagnostic meta)`, `kind=${kind}`, '', '--- breadcrumbs ---', crumbs || '(aucun)', '', '--- recent logs ---', logs || '(aucun)'].join('\n'),
          48_000,
        );
      }
    }
    const env = b.env || getAppEnv();
    const deviceId = trunc(String(req.headers['x-device-id'] || b.deviceId || ''), 120);
    const userId = req.user && !req.user.isGuest ? req.userId : undefined;
    const userAgent = trunc(String(req.headers['user-agent'] || b.userAgent || ''), 400);
    const url = b.url ? trunc(b.url, 500) : undefined;
    const id = insertTelemetry({
      env,
      level,
      kind,
      message,
      stack,
      url,
      userAgent,
      userId,
      deviceId,
      meta,
      batteryLevel: typeof b.batteryLevel === 'number' ? b.batteryLevel : null,
      batteryCharging: typeof b.batteryCharging === 'boolean' ? b.batteryCharging : null,
      perf: b.perf,
    });
    // Auto-heal : titres lents / stall → re-warm format + disk (file d’attente / prochaine écoute)
    void import('./media/streamHeal.js')
      .then(({ healTrackFromTelemetry }) =>
        healTrackFromTelemetry({
          kind,
          level,
          meta: metaForAlert ?? meta,
          userId,
        }),
      )
      .catch(() => {});
    // Fire-and-forget : email admin sur error/fatal (throttle côté telemetryAlert)
    // metaForAlert = payload brut (logs complets) pour PDF / corps mail
    void import('./platform/telemetryAlert.js')
      .then(({ maybeAlertTelemetryError }) =>
        maybeAlertTelemetryError({
          id,
          env,
          level,
          kind,
          message,
          stack,
          url,
          userAgent,
          userId,
          deviceId,
          meta: metaForAlert ?? meta,
        }),
      )
      .catch((err) => console.error('[telemetry] alert', err));
    res.json({ ok: true, id });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post(
  '/api/telemetry/batch',
  rateLimit({ windowMs: 60_000, max: 12 }),
  authOptional,
  (req, res) => {
    try {
      const b = req.body || {};
      const raw = Array.isArray(b.events) ? b.events : [];
      const trunc = (v: unknown, n: number) => {
        const s = v == null ? '' : String(v);
        return s.length > n ? s.slice(0, n) + `\n…[truncated ${s.length - n} chars]` : s;
      };
      const env = b.env || getAppEnv();
      const deviceId = trunc(String(req.headers['x-device-id'] || b.deviceId || ''), 120);
      const userId = req.user && !req.user.isGuest ? req.userId : undefined;
      const userAgent = trunc(String(req.headers['user-agent'] || b.userAgent || ''), 400);
      const digestItems: Array<{
        id: string;
        level: string;
        kind: string;
        message?: string;
        count?: number;
        trackId?: string;
        http?: number;
      }> = [];
      // Une coupure réseau prolongée accumule bien plus de vingt erreurs, et
      // c'est justement ce qu'on veut pouvoir lire dans le rapport.
      for (const ev of raw.slice(0, 2_500)) {
        if (!ev || typeof ev !== 'object') continue;
        const e = ev as Record<string, unknown>;
        const level = trunc(e.level || 'error', 32);
        const kind = trunc(e.kind || 'client', 64);
        const message = e.message ? trunc(e.message, 8_000) : undefined;
        const id = insertTelemetry({
          env,
          level,
          kind,
          message,
          stack: e.stack ? trunc(e.stack, 24_000) : undefined,
          userAgent,
          userId,
          deviceId,
          meta: {
            batch: true,
            count: typeof e.count === 'number' ? e.count : 1,
            trackId: e.trackId,
            http: e.http,
            code: e.code,
            ts: e.ts,
            firstTs: e.firstTs,
            // Horodatage de chaque répétition : restitue le rythme d'une rafale
            // sans stocker mille fois la même erreur.
            times: Array.isArray(e.times) ? e.times.slice(0, 200) : undefined,
            // Détail conservé par l'appareil pendant la coupure — c'est la
            // matière du rapport, il ne faut surtout pas la jeter ici.
            title: e.title,
            artist: e.artist,
            diagnosis: e.diagnosis,
            positionMs: e.positionMs,
            durationMs: e.durationMs,
            streak: e.streak,
            network: e.network ?? e.networkish,
            local: e.local,
            appVersion: e.appVersion,
            model: e.model,
            manufacturer: e.manufacturer,
            sdk: e.sdk,
            breadcrumbs: e.breadcrumbs,
            recentLogs: e.recentLogs,
          },
        });
        void import('./media/streamHeal.js')
          .then(({ healTrackFromTelemetry }) =>
            healTrackFromTelemetry({
              kind,
              level,
              message,
              userId,
              meta: {
                trackId: e.trackId,
                title: e.title,
                artist: e.artist,
                diagnosis: e.diagnosis,
              },
            }),
          )
          .catch(() => {});
        digestItems.push({
          id,
          level,
          kind,
          message,
          count: typeof e.count === 'number' ? e.count : 1,
          trackId: typeof e.trackId === 'string' ? e.trackId : undefined,
          http: typeof e.http === 'number' ? e.http : undefined,
        });
        // Crash / erreur player tamponnés : mail individuel (throttle) avec crumbs+logs
        // — le digest seul listait les titres sans breadcrumbs → mails « vides ».
        const lv = String(level || '').toLowerCase();
        const kindStr = String(kind || '');
        if (
          lv === 'fatal' ||
          kindStr.includes('crash') ||
          (lv === 'error' && (kindStr.includes('android.player') || kindStr.includes('android.user_report')))
        ) {
          const alertStack = e.stack ? trunc(e.stack, 24_000) : undefined;
          const alertMeta = {
            batch: true,
            count: typeof e.count === 'number' ? e.count : 1,
            trackId: e.trackId,
            title: e.title,
            artist: e.artist,
            diagnosis: e.diagnosis,
            http: e.http,
            code: e.code,
            streak: e.streak,
            network: e.network ?? e.networkish,
            local: e.local,
            appVersion: e.appVersion,
            model: e.model,
            manufacturer: e.manufacturer,
            sdk: e.sdk,
            breadcrumbs: e.breadcrumbs,
            recentLogs: typeof e.recentLogs === 'string' ? trunc(e.recentLogs, 24_000) : undefined,
          };
          void import('./platform/telemetryAlert.js')
            .then(({ maybeAlertTelemetryError }) =>
              maybeAlertTelemetryError({
                id,
                env,
                level,
                kind,
                message,
                stack: alertStack,
                userAgent,
                userId,
                deviceId,
                meta: alertMeta,
              }),
            )
            .catch((err) => console.error('[telemetry] batch alert', err));
        }
      }
      void import('./platform/telemetryAlert.js')
        .then(({ maybeAlertTelemetryDigest }) =>
          maybeAlertTelemetryDigest({ env, deviceId, userId, userAgent, events: digestItems }),
        )
        .catch((err) => console.error('[telemetry] digest', err));
      res.json({ ok: true, ingested: digestItems.length });
    } catch (err) {
      res.status(400).json({ error: String((err as Error).message || err) });
    }
  },
);

/** Rapport batterie détaillé → email (dev@ / BATTERY_REPORT_TO) + PJ zip optionnelle. */
app.post(
  '/api/telemetry/battery-report',
  rateLimit({ windowMs: 60_000, max: 6 }),
  authRequired,
  async (req, res) => {
    try {
      const raw = (req.body || {}) as Record<string, unknown>;
      const device = raw.device && typeof raw.device === 'object' ? (raw.device as Record<string, unknown>) : {};
      const enriched = enrichBatteryReport(raw as BatteryReportPayload, {
        userId: req.userId,
        deviceId: String(req.headers['x-device-id'] || device.serial || ''),
      });
      const result = await sendBatteryOptimizationMail(enriched);
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({ error: String((err as Error).message || err) });
    }
  },
);

// Accueil = 8 mix × 4 covers + shelves → 120/min saturait vite (429 → tuiles vides)
app.get('/api/img', rateLimit({ windowMs: 60_000, max: 900 }), (req, res) => void handleImageProxy(req, res));

app.patch('/api/auth/profile', authRequired, (req, res) => {
  try {
    if (req.user?.isGuest) {
      res.status(400).json({ error: 'Crée un compte pour modifier ton profil' });
      return;
    }
    const user = updateUserProfile(req.userId!, {
      name: req.body?.name,
      email: req.body?.email,
      picture: req.body?.picture,
    });
    res.json({ user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.get('/api/auth/passkeys', authRequired, (req, res) => {
  if (req.user?.isGuest) {
    res.status(400).json({ error: 'Compte requis' });
    return;
  }
  res.json({ passkeys: listPasskeys(req.userId!) });
});

/** Digital Asset Links — Passkeys / Credential Manager + App Links Android */
app.get('/.well-known/assetlinks.json', (_req, res) => {
  const fps = (process.env.ANDROID_SHA256_FINGERPRINTS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const fingerprints =
    fps.length > 0
      ? fps
      : ['3C:F6:C5:32:1D:A1:51:7E:79:94:0C:9E:25:51:4A:63:9B:2C:44:9E:3E:FF:7D:F7:47:68:76:CB:F6:F4:C1:1F'];
  const packages = new Set(
    (process.env.ANDROID_PACKAGE_NAMES || process.env.ANDROID_PACKAGE_NAME || 'cloud.hubera.music,ovh.delhomme.ytmusic')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  // Flavor debug / Samsung DEV
  if (packages.has('ovh.delhomme.ytmusic')) {
    packages.add('ovh.delhomme.ytmusic.dev');
    packages.add('cloud.hubera.music');
    packages.add('cloud.hubera.music.dev');
  }
  packages.add('cloud.hubera.music');
  packages.add('cloud.hubera.music.dev');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).json(
    [...packages].map((package_name) => ({
      relation: [
        'delegate_permission/common.handle_all_urls',
        'delegate_permission/common.get_login_creds',
      ],
      target: {
        namespace: 'android_app',
        package_name,
        sha256_cert_fingerprints: fingerprints,
      },
    })),
  );
});

app.post('/api/auth/passkeys/register/options', authRequired, async (req, res) => {
  try {
    if (req.user?.isGuest) {
      res.status(400).json({ error: 'Compte requis pour enregistrer une passkey' });
      return;
    }
    const rpID = getRpID(req.hostname, String(req.headers.origin || ''));
    const options = await beginRegistration(
      req.userId!,
      req.user!.email,
      req.user!.name,
      rpID,
    );
    res.json(options);
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/passkeys/register/verify', authRequired, async (req, res) => {
  try {
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || req.hostname);
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http');
    const rawOrigin = String(req.headers.origin || getOrigin(host, proto));
    const origin = rawOrigin;
    const rpID = rawOrigin.startsWith('android:')
      ? getRpID(host, rawOrigin)
      : getRpID(new URL(rawOrigin).hostname, rawOrigin);
    const result = await finishRegistration(
      req.userId!,
      req.body?.credential || req.body,
      rpID,
      origin,
      req.body?.name,
    );
    res.json({ ok: true, passkey: result, passkeys: listPasskeys(req.userId!) });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.delete('/api/auth/passkeys/:id', authRequired, (req, res) => {
  const ok = deletePasskey(req.userId!, String(req.params.id));
  res.json({ ok, passkeys: listPasskeys(req.userId!) });
});

app.post('/api/auth/passkeys/login/options', async (req, res) => {
  try {
    const origin = String(req.headers.origin || '');
    const rpID = origin.startsWith('android:')
      ? getRpID(req.hostname, origin)
      : origin
        ? getRpID(new URL(origin).hostname, origin)
        : getRpID(req.hostname);
    const options = await beginAuthentication(rpID, req.body?.email ? String(req.body.email) : undefined);
    res.json(options);
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/auth/passkeys/login/verify', async (req, res) => {
  try {
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || req.hostname);
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http');
    const rawOrigin = String(req.headers.origin || getOrigin(host, proto));
    const rpID = rawOrigin.startsWith('android:')
      ? getRpID(host, rawOrigin)
      : getRpID(new URL(rawOrigin).hostname, rawOrigin);
    const userId = await finishAuthentication(req.body?.credential || req.body, rpID, rawOrigin);
    const user = findUserById(userId);
    if (!user) {
      res.status(401).json({ error: 'Utilisateur introuvable' });
      return;
    }
    const session = await issueSession(user, 'passkey');
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', session.token, opts);
    res.cookie('ytm_refresh', session.refreshToken, { ...opts, httpOnly: true });
    res.json(session);
  } catch (err) {
    res.status(401).json({ error: String((err as Error).message || err) });
  }
});

/** Login QR : appareil à connecter démarre une session (affiche le QR). */
app.post('/api/auth/device-login/start', (req, res) => {
  res.json(startDeviceLogin(publicOriginFromRequest(req)));
});

/** Poll jusqu’à approbation — renvoie la session une fois. */
app.post('/api/auth/device-login/poll', async (req, res) => {
  try {
    const id = String(req.body?.id || '').trim();
    const pollSecret = String(req.body?.pollSecret || '').trim();
    const r = pollDeviceLogin(id, pollSecret);
    if (r.status === 'pending') {
      res.json({ status: 'pending' });
      return;
    }
    if (r.status === 'expired') {
      res.json({ status: 'expired' });
      return;
    }
    if (r.status === 'error') {
      res.status(400).json({ status: 'error', error: r.error });
      return;
    }
    if (r.status !== 'approved') {
      res.status(400).json({ status: 'error', error: 'État inconnu' });
      return;
    }
    const user = findUserById(r.userId);
    if (!user) {
      res.status(401).json({ error: 'Utilisateur introuvable' });
      return;
    }
    const session = await issueSession(user, 'device-qr');
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', session.token, opts);
    res.cookie('ytm_refresh', session.refreshToken, { ...opts, httpOnly: true });
    res.json({ status: 'approved', ...session });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** Mobile / navigateur déjà connecté approuve le QR. */
app.post('/api/auth/device-login/approve', authRequired, (req, res) => {
  const id = String(req.body?.id || '').trim();
  const code = String(req.body?.code || '').trim();
  const r = approveDeviceLogin(id, code, req.userId!);
  if (!r.ok) {
    res.status(400).json({ error: r.error });
    return;
  }
  res.json({ ok: true });
});

/** Statut léger (sans consommer) pour l’UI d’approbation. */
app.get('/api/auth/device-login/peek', (req, res) => {
  const id = String(req.query.id || '').trim();
  const s = getDeviceLogin(id);
  if (!s) {
    res.status(404).json({ error: 'Introuvable' });
    return;
  }
  res.json({
    status: s.status,
    expiresAt: s.expiresAt,
    expired: s.expiresAt < Date.now() || s.status === 'expired',
  });
});

/** Compte connecté → QR pour connecter un autre appareil. */
app.post('/api/auth/device-login/invite', authRequired, (req, res) => {
  res.json(inviteDeviceLogin(req.userId!, publicOriginFromRequest(req)));
});

/** L’autre appareil ouvre le lien d’invite et récupère la session. */
app.post('/api/auth/device-login/claim', async (req, res) => {
  try {
    const claim = String(req.body?.claim || req.body?.token || '').trim();
    const r = claimDeviceLogin(claim);
    if (!r.ok) {
      res.status(400).json({ error: r.error });
      return;
    }
    const user = findUserById(r.userId);
    if (!user) {
      res.status(401).json({ error: 'Utilisateur introuvable' });
      return;
    }
    const session = await issueSession(user, 'device-invite');
    const opts = sessionCookieOptions(req);
    res.cookie('ytm_token', session.token, opts);
    res.cookie('ytm_refresh', session.refreshToken, { ...opts, httpOnly: true });
    scheduleUserTasteWarm(user.id, [], { force: true, disk: 12 });
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  authRequired(req, res, () => {
    const user = findUserById(req.userId!);
    if (!user || !isAdminUser(user)) {
      res.status(403).json({ error: 'Admin requis' });
      return;
    }
    next();
  });
}

app.get('/api/admin/status', requireAdmin, (_req, res) => {
  const rt = loadRuntimeSettings();
  res.json({
    ...deployInfo(PORT),
    env: getAppEnv(),
    telemetry: telemetryStats(),
    deploy: deployAdminHints(),
    youtubeCookies: youtubeCookiesStatus(),
    settings: {
      allowRegister: authAllowRegister(),
      allowRegisterOverride: rt.allowRegister,
      updatedAt: rt.updatedAt,
      privateMode: authPrivateMode(),
    },
    apkTicket: latestLiveApkTicket(PORT),
  });
});

app.get('/api/admin/telemetry', requireAdmin, (req, res) => {
  res.json({
    stats: telemetryStats(),
    events: listTelemetry({
      level: req.query.level ? String(req.query.level) : undefined,
      limit: Number(req.query.limit || 100),
      offset: Number(req.query.offset || 0),
    }),
  });
});

/** Erreur groupée → tâche Hubera Docs (bug, colonne todo). Le jeton est celui de l’admin, pas un secret du dépôt. */
app.post('/api/admin/docs-task', requireAdmin, async (req, res) => {
  const header = req.headers.authorization;
  const bearer = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const cookie = String((req as { cookies?: { ytm_token?: string } }).cookies?.ytm_token || '').trim();
  const result = await postDocsTask(
    {
      title: req.body?.title,
      body: req.body?.body,
      project: req.body?.project,
      priority: req.body?.priority,
    },
    {
      origin: process.env.DOCS_API_URL || 'https://docs.hubera.cloud',
      accessToken: bearer || cookie,
    },
  );
  res.status(result.ok ? 201 : 200).json({
    ok: result.ok,
    id: result.id,
    error: result.error,
    status: result.status,
    task: result.task,
  });
});

app.get('/api/admin/playback-trace', requireAdmin, (req, res) => {
  res.json({
    ok: true,
    ...listPlaybackTrace({ limit: Number(req.query.limit || 400) }),
  });
});

/**
 * Santé du démarrage rapide : compteurs de préchargement, échecs récents,
 * incidents Docs/mail. Permet au cockpit Hubera de voir si le pipeline
 * « instantané » fonctionne, sans se connecter au VPS.
 */
app.get('/api/admin/fast-start', requireAdmin, (_req, res) => {
  res.json({
    ok: true,
    fastStart: fastStartStats(),
    healthHub: streamHealthHubStats(),
    incidents: streamIncidentStats(),
    failures: recentPlaybackFailures(40),
  });
});

/**
 * Réparation à la demande d'un titre, pour tout le monde.
 * `POST /api/admin/heal-track` { videoId, title?, artist?, reason? }
 */
app.post('/api/admin/heal-track', requireAdmin, async (req, res) => {
  const videoId = String(req.body?.videoId || req.body?.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    res.status(400).json({ ok: false, error: 'videoId invalide' });
    return;
  }
  try {
    const out = await healTrackForEveryone(videoId, {
      userId: req.userId,
      title: typeof req.body?.title === 'string' ? req.body.title : undefined,
      artist: typeof req.body?.artist === 'string' ? req.body.artist : undefined,
      reason: String(req.body?.reason || 'admin'),
      record: req.body?.record !== false,
    });
    res.json({ ok: Boolean(out?.ok), result: out });
  } catch (err) {
    res.status(500).json({ ok: false, error: String((err as Error).message || err) });
  }
});

/**
 * User cases de chaque app Hubera (parcours Admin + Standard) + diagramme
 * Mermaid prêt à rendre. Lu depuis `products/<app>/user-cases.json`.
 */
app.get('/api/admin/user-cases', requireAdmin, (_req, res) => {
  res.json(userCasesOverview());
});

/**
 * Bugs remontés : e-mails (Himalaya) + tâches Hubera Docs.
 * `?limit=` borne le nombre d'entrées par source.
 */
app.get('/api/admin/bugs', requireAdmin, async (req, res) => {
  const limit = Number(req.query.limit || 10);
  const data = await bugsOverview({ limit });
  res.json(data);
});

app.get('/api/admin/library-health', requireAdmin, async (_req, res) => {
  try {
    const { sharedCatalogStats } = await import('./library/sharedCatalog.js');
    res.json({ ...libraryHealthStatus(), shared: sharedCatalogStats(), playability: playabilitySweepStatus() });
  } catch {
    res.json({ ...libraryHealthStatus(), playability: playabilitySweepStatus() });
  }
});

app.get('/api/admin/playability', requireAdmin, (_req, res) => {
  res.json({ ok: true, forceUpdate: false, ...playabilitySweepStatus() });
});

/** Balayage jouabilité — admin/deploy uniquement, jamais public. */
app.post('/api/admin/playability/sweep', requireAdmin, async (req, res) => {
  try {
    const body = (req.body || {}) as {
      limit?: number;
      ids?: string[];
      user?: string;
      userId?: string;
      dryRun?: boolean;
      recover?: boolean;
    };
    const summary = await runPlayabilitySweep({
      limit: Math.max(1, Math.min(40, Number(body.limit || 8))),
      ids: Array.isArray(body.ids) ? body.ids.map(String) : undefined,
      userEmail: body.user,
      userId: body.userId,
      dryRun: body.dryRun === true,
      recover: body.recover !== false,
      concurrency: 2,
      sleepMs: 800,
    });
    res.json({ ok: true, forceUpdate: false, ...summary });
  } catch (err) {
    res.status(500).json({ ok: false, error: String((err as Error).message || err) });
  }
});

/** Aperçu / envoi forcé du digest chargement 12h30. */
app.get('/api/admin/playback-digest', requireAdmin, async (_req, res) => {
  try {
    const digest = await buildPlaybackDigest();
    res.json({
      ok: true,
      subject: digest.subject,
      totalEvents: digest.totalEvents,
      trackCount: digest.trackCount,
      byKind: digest.byKind,
      previewText: digest.text.slice(0, 4000),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: String((err as Error).message || err) });
  }
});

app.post('/api/admin/playback-digest/send', requireAdmin, async (req, res) => {
  try {
    const force = req.body?.force !== false;
    const r = await sendPlaybackDigestNow({ force });
    res.json(r);
  } catch (err) {
    res.status(500).json({ ok: false, error: String((err as Error).message || err) });
  }
});

app.get('/api/admin/library-warm', requireAdmin, (_req, res) => {
  res.json({ ok: true, ...libraryWarmSweepStatus(), health: libraryHealthStatus() });
});

app.post('/api/admin/library-warm', requireAdmin, async (_req, res) => {
  try {
    const r = await runLibraryWarmSweepOnce();
    res.json({ ok: true, ...r, status: libraryWarmSweepStatus() });
  } catch (err) {
    res.status(500).json({ ok: false, error: String((err as Error).message || err) });
  }
});

/** Vide les files warm disque (urgence : écoute Nothing/Samsung timeout). */
app.post('/api/admin/library-warm/clear', requireAdmin, (_req, res) => {
  suspendBackgroundDiskWarm();
  res.json({ ok: true, ...libraryWarmSweepStatus(), health: libraryHealthStatus() });
});

app.get('/api/admin/mail-outbox', requireAdmin, (_req, res) => {
  res.json({ mails: listMailOutbox(80) });
});

app.get('/api/admin/smtp', requireAdmin, (_req, res) => {
  res.json({ smtp: smtpPublicConfig(), env: getAppEnv(), appUrl: process.env.APP_URL || null });
});

app.post('/api/admin/smtp/test', requireAdmin, async (req, res) => {
  try {
    const to = String(req.body?.to || req.user?.email || '').trim();
    const result = await testSmtp(to || undefined);
    res.status(result.ok ? 200 : 502).json(result);
  } catch (err) {
    res.status(500).json({ ok: false, error: String((err as Error).message || err) });
  }
});

app.post('/api/admin/build', requireAdmin, (_req, res) => {
  res.json(startBuild());
});

app.get('/api/admin/build', requireAdmin, (_req, res) => {
  res.json(getBuildJob());
});

/** Compile + publie l’APK (SDK Android requis sur la machine API). body.target = auto|lan|app_url|URL */
app.post('/api/admin/apk/build', requireAdmin, (req, res) => {
  const target = String(req.body?.target || 'auto').trim() || 'auto';
  res.json(startApkBuild(target, PORT));
});

/**
 * Upload d’une APK déjà compilée (idéal Portainer : pas de SDK dans le conteneur).
 * Body brut = octets APK. Headers optionnels : X-Apk-Api-Base-Url, X-Apk-Version-Name.
 */
app.post('/api/admin/apk/upload', requireAdmin, (req, res) => {
  try {
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body || []);
    const apiBaseUrl = String(
      req.headers['x-apk-api-base-url'] ||
        process.env.ANDROID_API_BASE_URL ||
        process.env.APP_URL ||
        `https://ytmusic.delhomme.ovh`,
    )
      .trim()
      .replace(/\/$/, '');
    const versionName = String(req.headers['x-apk-version-name'] || '').trim() || undefined;
    const versionCode = Number(req.headers['x-apk-version-code'] || 0) || undefined;
    const published = publishApkBuffer(buf, { apiBaseUrl, versionName, versionCode });
    res.json({ ok: true, ...published, apk: getApkJob() });
  } catch (err) {
    res.status(400).json({ ok: false, error: String((err as Error).message || err) });
  }
});

app.get('/api/admin/apk', requireAdmin, (_req, res) => {
  res.json(getApkJob());
});

app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  const rt = loadRuntimeSettings();
  res.json({
    allowRegister: authAllowRegister(),
    allowRegisterOverride: rt.allowRegister,
    updatedAt: rt.updatedAt,
    privateMode: authPrivateMode(),
    envAllowRegister: process.env.AUTH_ALLOW_REGISTER || null,
    maintenance: rt.maintenance,
    maintenanceMessage: rt.maintenanceMessage,
    maintenanceUntil: rt.maintenanceUntil,
    maintenanceBlockPlayback: rt.maintenanceBlockPlayback,
    publicMaintenance: publicMaintenanceStatus(),
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const body = req.body || {};
  const patch: Parameters<typeof saveRuntimeSettings>[0] = {};
  if (typeof body.allowRegister === 'boolean') {
    patch.allowRegister = body.allowRegister;
  }
  if (typeof body.maintenance === 'boolean') {
    patch.maintenance = body.maintenance;
    if (!body.maintenance) {
      patch.maintenanceMessage = null;
      patch.maintenanceUntil = null;
      patch.maintenanceBlockPlayback = false;
    }
  }
  if (typeof body.maintenanceMessage === 'string' || body.maintenanceMessage === null) {
    patch.maintenanceMessage = body.maintenanceMessage;
  }
  if (typeof body.maintenanceUntil === 'number' || body.maintenanceUntil === null) {
    patch.maintenanceUntil = body.maintenanceUntil;
  }
  if (typeof body.maintenanceBlockPlayback === 'boolean') {
    patch.maintenanceBlockPlayback = body.maintenanceBlockPlayback;
  }
  if (Object.keys(patch).length === 0) {
    res.status(400).json({
      error: 'Aucun champ reconnu (allowRegister, maintenance, maintenanceMessage, maintenanceUntil, maintenanceBlockPlayback)',
    });
    return;
  }
  const rt = saveRuntimeSettings(patch);
  let ticket: ReturnType<typeof issueApkTicket> | null = null;
  if (patch.allowRegister === true) {
    ticket = issueApkTicket('register', req.userId, PORT);
  }
  res.json({
    ok: true,
    allowRegister: authAllowRegister(),
    allowRegisterOverride: rt.allowRegister,
    updatedAt: rt.updatedAt,
    maintenance: rt.maintenance,
    maintenanceMessage: rt.maintenanceMessage,
    maintenanceUntil: rt.maintenanceUntil,
    maintenanceBlockPlayback: rt.maintenanceBlockPlayback,
    publicMaintenance: publicMaintenanceStatus(),
    apkTicket: ticket,
  });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const users = listAdminUsers();
  res.json({
    users,
    missingGoogle: users.filter((u) => !u.ytmLinked).length,
  });
});

/** Candidats warm cache .m4a pour tous les comptes (history/likes/library). */
app.get('/api/admin/warm-candidates', requireAdmin, (req, res) => {
  const maxPerUser = Number(req.query.maxPerUser || 60);
  const maxTotal = Number(req.query.maxTotal || 500);
  const candidates = listWarmCandidates({ maxPerUser, maxTotal });
  res.json({
    count: candidates.length,
    candidates,
  });
});

/** Déclenche un cycle de warm global (fond) — tous les comptes. */
app.post('/api/admin/taste-warm', requireAdmin, async (_req, res) => {
  const result = await runGlobalTasteWarmOnce();
  res.json({ ok: true, ...result });
});

app.post('/api/admin/apk/ticket', requireAdmin, (req, res) => {
  const reason = String(req.body?.reason || 'download') === 'register' ? 'register' : 'download';
  const ticket = issueApkTicket(reason, req.userId, PORT, { exclusive: true, maxUses: 3 });
  res.json({ ok: true, ...ticket });
});

/** Meta APK publique (page /install) — pas de binaire. */
app.get('/api/install/apk-info', (req, res) => {
  const info = deployInfo(PORT).apk;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  const origin = host ? `https://${host}` : 'https://music.hubera.cloud';
  res.json({
    ready: Boolean(info.ready),
    versionName: info.versionName,
    versionCode: info.versionCode,
    sizeBytes: info.sizeBytes,
    builtAt: info.builtAt,
    package: 'cloud.hubera.music',
    installPath: '/install',
    installUrl: `${origin}/install`,
    hubera: huberaNotice(),
  });
});

app.get('/api/hubera/legacy-status', (_req, res) => {
  res.json(huberaLegacyStatus());
});

/**
 * Ticket public pour télécharger l’APK native (pas la PWA).
 * Rate-limité ; multi-GET pour prefetch Xiaomi/Chrome.
 */
app.post('/api/install/apk-ticket', (req, res) => {
  const ip = String(
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '',
  );
  if (!allowPublicApkTicket(ip)) {
    res.status(429).json({ error: 'Trop de demandes — réessaie dans quelques minutes' });
    return;
  }
  const path = getApkPath(MUSIC_PKG_HUBERA);
  if (!path) {
    res.status(404).json({
      error: 'APK non publiée',
      hint: 'Admin → Déploiement mobile → Uploader l’APK',
    });
    return;
  }
  const ticket = issueApkTicket('public', undefined, PORT, {
    exclusive: false,
    maxUses: 8,
    ttlMs: 2 * 60 * 60_000,
  });
  const info = deployInfo(PORT).apk;
  res.json({
    ok: true,
    ...ticket,
    versionName: info.versionName,
    versionCode: info.versionCode,
    sizeBytes: info.sizeBytes,
  });
});

/** Mise en prod depuis Admin local : web (git→GHCR→redeploy CE) / apk / all */
app.get('/api/admin/deploy', requireAdmin, (_req, res) => {
  res.json(deployAdminHints());
});

app.post('/api/admin/deploy', requireAdmin, (req, res) => {
  try {
    const mode = String(req.body?.mode || 'web').trim() as DeployMode;
    res.json(startAdminDeploy(mode));
  } catch (err) {
    res.status(400).json({ ok: false, error: String((err as Error).message || err), job: getDeployJob() });
  }
});

/** Cookies YouTube (anti-bot VPS) — header Cookie depuis DevTools. */
app.get('/api/admin/youtube-cookies', requireAdmin, (_req, res) => {
  res.json(youtubeCookiesStatus());
});

app.post('/api/admin/youtube-cookies', requireAdmin, (req, res) => {
  try {
    const cookie = String(req.body?.cookie || req.body?.cookies || '');
    const status = saveYoutubeCookieHeader(cookie);
    resetYT();
    res.json({ ok: true, ...status });
  } catch (err) {
    res.status(400).json({ ok: false, error: String((err as Error).message || err) });
  }
});

app.delete('/api/admin/youtube-cookies', requireAdmin, (_req, res) => {
  const status = clearYoutubeCookieHeader();
  resetYT();
  res.json({ ok: true, ...status });
});

/** OAuth TV une fois — streams musique sur VPS sans PC / sans proxy payant. */
app.get('/api/admin/youtube-stream-oauth', requireAdmin, (_req, res) => {
  res.json({
    ...getStreamDeviceOauthStatus(),
    configured: streamOauthConfigured(),
    hint: 'POST /api/admin/youtube-stream-oauth/start → ouvre google.com/device → entre le code',
  });
});

app.post('/api/admin/youtube-stream-oauth/start', requireAdmin, async (_req, res) => {
  try {
    const started = await startStreamDeviceOauth();
    res.json({ ok: true, ...started });
  } catch (err) {
    res.status(400).json({ ok: false, error: String((err as Error).message || err) });
  }
});

app.delete('/api/admin/youtube-stream-oauth', requireAdmin, (_req, res) => {
  clearStreamOauthTokens();
  resetYT();
  res.json({ ok: true, ...getStreamDeviceOauthStatus(), configured: false });
});

function apkDownloadAuthorized(req: import('express').Request) {
  const secret = (process.env.APK_DOWNLOAD_TOKEN || '').trim();
  const env = process.env.APP_ENV || 'local';
  // Production : secret obligatoire (sauf utilisateur connecté — voir routes)
  if (!secret) return env !== 'production' && env !== 'preprod';
  const q = typeof req.query?.key === 'string' ? req.query.key : '';
  const header = String(req.headers['x-apk-token'] || '');
  return q === secret || header === secret;
}

function apkDownloadOrAccount(req: import('express').Request) {
  if (apkDownloadAuthorized(req)) return true;
  // Compte connecté (app mobile in-app update) — pas les invités
  return Boolean(req.userId && req.user && !req.user.isGuest);
}

/** Relais VPS→maison : autorise le stream sans JWT (API locale privée + header). */
function isHomeStreamRelay(req: Request): boolean {
  if (String(req.headers['x-ytm-stream-relay'] || '') !== '1') return false;
  const env = process.env.APP_ENV || 'local';
  if (env === 'local' || env === 'development') return true;
  const secret = (process.env.STREAM_RELAY_TOKEN || '').trim();
  if (!secret) return false;
  return String(req.headers['x-ytm-stream-relay-token'] || '') === secret;
}

/** Téléchargement APK : ticket one-shot (?t=) · JWT compte · APK_DOWNLOAD_TOKEN. */
app.get('/api/deploy/apk', authOptional, (req, res) => {
  const ticketTok = typeof req.query?.t === 'string' ? req.query.t.trim() : '';
  let ticketReason: string | null = null;
  if (ticketTok) {
    const consumed = consumeApkTicket(ticketTok);
    if (!consumed.ok) {
      res.status(410).json({ error: consumed.error });
      return;
    }
    ticketReason = consumed.reason;
  } else if (!apkDownloadOrAccount(req)) {
    const rawPkg = String(req.query.package || req.query.clientPackage || '');
    const wantsLegacy = rawPkg === 'ovh.delhomme.ytmusic';
    if (wantsLegacy) {
      res.status(401).json({ error: 'Lien APK protégé — demande un QR à l’admin' });
      return;
    }
    // Canal Hubera : même fichier que /install — l’OTA in-app ne doit plus 401.
  }
  let pkg = String(req.query.package || req.query.clientPackage || '');
  if (ticketReason === 'public' && !pkg) pkg = MUSIC_PKG_HUBERA;
  const wantsBeta = String(req.query.channel || '') === 'beta';
  if (wantsBeta && !isBetaAccount(req.user?.email, process.env.HUBERA_BETA_EMAILS || '')) {
    res.status(404).json({ error: 'APK non publiée' });
    return;
  }
  const path = wantsBeta ? getBetaApkPath() : getApkPath(pkg);
  if (!path) {
    res.status(404).json({
      error: 'APK non publiée',
      hint: 'Admin → Déploiement mobile → Uploader l’APK, ou make android-upload-apk',
    });
    return;
  }
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="Hubera-Music.apk"');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path);
});

app.get('/api/deploy/apk/info', authOptional, (req, res) => {
  pingFromRequest(req.query as Record<string, unknown>, String(req.headers['user-agent'] || ''));
  const pkg = String(req.query.clientPackage || req.query.package || '') || MUSIC_PKG_HUBERA;
  const info = apkPublicInfo(PORT, pkg);
  const liveExisting = latestLiveApkTicket(PORT);
  const live =
    liveExisting && liveExisting.remainingUses >= 3
      ? liveExisting
      : issueApkTicket('public', 'apk-info', PORT, {
          exclusive: false,
          maxUses: 16,
          ttlMs: 2 * 60 * 60_000,
        });
  const slotPkg =
    pkg.includes('ovh.delhomme.ytmusic') && !pkg.includes('cloud.hubera')
      ? 'ovh.delhomme.ytmusic'
      : 'cloud.hubera.music';
  const downloadPath = `/api/deploy/apk?t=${encodeURIComponent(live.token)}&package=${encodeURIComponent(slotPkg)}`;
  const downloadUrl = `https://music.hubera.cloud${downloadPath}`;
  res.json({
    ready: info.ready,
    versionName: info.versionName,
    versionCode: info.versionCode,
    apiBaseUrl: 'https://music.hubera.cloud',
    builtAt: info.builtAt,
    sizeBytes: info.sizeBytes,
    downloadPath,
    downloadUrl,
    package: info.package ?? slotPkg,
    forceUpdate: false,
    hubera: huberaNotice(),
    aliases: [
      'https://music.hubera.cloud',
      'https://plm.delhomme.ovh',
      'https://ytmusic.delhomme.ovh',
      'https://ytm.delhomme.ovh',
      'https://pue-la-merde.delhomme.ovh',
      'https://peule-la-merde.delhomme.ovh',
    ],
  });
});

// Deploy info also available lightly for logged-in users (QR on profile) — LAN URLs only
app.get('/api/deploy/info', accountRequired, (_req, res) => {
  const info = deployInfo(PORT);
  res.json({
    urls: info.urls,
    lan: info.lan,
    port: info.port,
    built: info.built,
    apk: {
      ready: info.apk.ready,
      downloadUrl: info.apk.downloadUrl,
      apiBaseUrl: info.apk.apiBaseUrl,
      versionName: info.apk.versionName,
    },
  });
});

app.get('/api/home', accountRequired, async (req, res) => {
  try {
    const userId = req.userId!;
    const history = getHistory(userId, 40);
    const top = getTopListened(userId, 25);
    const likedPl = listLikedPlaylists(userId);
    const localPl = listPlaylists(userId, { includeTracks: false });

    // reco perso + home YT + similar en parallèle (gros gain cold start)
    // Budgets stricts : sans ça homeReco (N×search) + similarForUser(getRelated/hydrate)
    // saturent facilement 17–40s sur prod. Shelves utiles locales d’abord ; suite via /home/more.
    const HOME_YT_MS = 3_000;
    const HOME_RECO_MS = 3_000;
    const HOME_SIM_MS = 2_000;

    const similarPromise =
      top[0] && /^[a-zA-Z0-9_-]{11}$/.test(top[0].id)
        ? // Fast = upNext léger ; similarForUser({full:false}) appelle encore getRelated+hydrate~40
          Promise.race([
            similarForUserFast(userId, top[0].id, top[0]).catch(() => null),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), HOME_SIM_MS)),
          ])
        : Promise.resolve(null);

    const ytHomePromise = Promise.race([
      getHome().catch(() => [] as Awaited<ReturnType<typeof getHome>>),
      new Promise<Awaited<ReturnType<typeof getHome>>>((resolve) =>
        setTimeout(() => resolve([]), HOME_YT_MS),
      ),
    ]);

    const [reco, ytHome, sim] = await Promise.all([
      homeReco(userId, { budgetMs: HOME_RECO_MS }),
      ytHomePromise,
      similarPromise,
    ]);

    // Préchauffe async des mixes catégorie (ne bloque pas la réponse home)
    warmCategoryMixes(userId, 3);
    // Si le budget YT a sauté, relance en fond pour le cache suivant
    if (!ytHome.length) {
      void getHome().catch(() => undefined);
    }
    // Enrichit « Rapide · pour toi » en fond (cache mix) sans bloquer Accueil
    if (top[0] && /^[a-zA-Z0-9_-]{11}$/.test(top[0].id) && !sim?.tracks?.length) {
      void similarForUser(userId, top[0].id, top[0], { full: false }).catch(() => undefined);
    }

    const personal: Awaited<ReturnType<typeof getHome>> = [
      ...(reco.shelves as Awaited<ReturnType<typeof getHome>>),
    ];

    if (likedPl.length) {
      personal.push({
        title: 'Playlists aimées',
        items: likedPl.map((p: any) => ({
          id: p.id,
          title: p.title || p.name,
          artists: p.author ? [{ name: String(p.author) }] : [],
          thumbnails: p.thumbnails || [],
          type: 'playlist' as const,
        })),
      });
    }
    if (localPl.length) {
      personal.push({
        title: 'Tes playlists',
        items: localPl.map((p) => ({
          id: `local:${p.id}`,
          title: p.name,
          artists: [{ name: `${p.tracks.length} titres` }],
          thumbnails: p.coverUrl
            ? [{ url: p.coverUrl }]
            : p.tracks[0]?.thumbnails || [],
          type: 'playlist' as const,
        })),
      });
    }

    if (sim?.tracks?.length) {
      personal.push({ title: 'Rapide · pour toi', items: sim.tracks.slice(0, 20) });
    }

    const shelves = [...personal, ...ytHome];
    const seeds = [...top, ...history]
      .map((t) => t.id)
      .filter((id) => /^[a-zA-Z0-9_-]{11}$/.test(id))
      .slice(0, 24);

    // Cold-start tous comptes : history/likes + seeds + premiers titres des shelves
    const shelfIds: string[] = [];
    for (const sh of shelves) {
      for (const it of (sh as { items?: { id?: string }[] }).items || []) {
        const id = String(it?.id || '');
        if (/^[a-zA-Z0-9_-]{11}$/.test(id)) shelfIds.push(id);
        if (shelfIds.length >= 20) break;
      }
      if (shelfIds.length >= 20) break;
    }
    scheduleUserTasteWarm(userId, [...seeds, ...shelfIds], { disk: 10 });
    // Rotation têtes aléatoire biblio (warm ~100 ids du créneau courant)
    try {
      getShuffleHeads(userId, { warm: true });
    } catch {
      /* ignore */
    }

    res.json({
      shelves,
      seeds,
      hasMore: true,
      page: 0,
      needsOnboarding: reco.needsOnboarding,
      radios: reco.radios,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/home/more', accountRequired, async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const seeds = String(req.query.seeds || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const result = await getHomeMore(page, seeds);
    res.json({ ...result, page });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/explore', accountRequired, async (req, res) => {
  try {
    // Léger : YT Explore seulement. Les radios se chargent une par une côté client.
    const yt = await getExplore().catch(() => [] as Awaited<ReturnType<typeof getExplore>>);
    const prefs = getPrefs(req.userId!);
    res.json({
      shelves: yt,
      needsOnboarding: !prefs.onboardingDone,
      radios: RADIO_CATEGORIES.map((c) => ({ id: c.id, title: c.title })),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** Rayon Podcasts / livres audio (écoute via flux audio comme un titre). */
app.get('/api/explore/spoken', accountRequired, async (req, res) => {
  try {
    const raw = String(req.query.kind || 'podcast').toLowerCase();
    const kind = raw === 'audiobook' || raw === 'livre-audio' || raw === 'livre_audio'
      ? 'audiobook'
      : 'podcast';
    res.json(await exploreSpoken(kind));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/mood/:id', accountRequired, async (req, res) => {
  try {
    const id = decodeURIComponent(p(req.params.id));
    const title = typeof req.query.title === 'string' ? req.query.title : '';
    res.json(await getMoodCategory(id, title));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/search', accountRequired, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().replace(/\s+/g, ' ');
    if (!q) {
      res.status(400).json({ error: 'query requise' });
      return;
    }
    const noHistory =
      req.query.noHistory === '1' ||
      req.query.noHistory === 'true' ||
      String(req.query.source || '') === 'prefs' ||
      // Frappe live / très courte : ne pas polluer l’historique
      q.length < 3;
    if (!noHistory) addSearchHistory(req.userId!, q);
    const payload = await search(q, String(req.query.filter || 'all'), { userId: req.userId! });
    res.json(payload);
    const songs =
      (payload as { songs?: Array<{ id?: string }>; topResult?: { id?: string } })?.songs || [];
    const warmIds = [
      (payload as { topResult?: { id?: string } })?.topResult?.id,
      ...songs.map((s) => s.id),
    ].filter((id): id is string => typeof id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(id));
    if (warmIds.length) {
      const uniq = [...new Set(warmIds)];
      // Pendant une écoute : 3 max (ne pas noyer yt-dlp / budget disque).
      // Au repos : 5 — assez pour le top + suivants, pas un burst de 20.
      const ahead = isPlaybackHot(90_000) ? 3 : 5;
      replaceSearchWarm(uniq.slice(0, ahead), req.userId!);
      ensurePlayableQueueAhead(uniq.slice(0, ahead), { userId: req.userId! });
      // Préchargement agressif : la réponse HTTP est déjà partie, on chauffe
      // toute la fenêtre visible (formats) + quelques .m4a pour un play instantané.
      speculativePrewarm(uniq, { userId: req.userId!, source: 'search' });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/search/suggestions', accountRequired, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const yt = q ? await searchSuggestions(q) : [];
    res.json({ suggestions: suggestSearch(req.userId!, q, yt) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/search/history', accountRequired, (req, res) => {
  res.json({ history: listSearchHistory(req.userId!, 40) });
});

app.post('/api/search/history', accountRequired, (req, res) => {
  const q = String(req.body?.query || '').trim();
  if (!q) {
    res.status(400).json({ error: 'query requise' });
    return;
  }
  addSearchHistory(req.userId!, q, {
    id: req.body?.clickedId,
    kind: req.body?.clickedKind,
    title: typeof req.body?.title === 'string' ? req.body.title : undefined,
    artist: typeof req.body?.artist === 'string' ? req.body.artist : undefined,
  });
  res.json({ ok: true, history: listSearchHistory(req.userId!, 40) });
});

/**
 * Feedback recherche utilisateur → apprentissage (query fautive → bon videoId).
 * kind: empty | wrong | confirm | correct_pick
 */
app.post(
  '/api/search/feedback',
  accountRequired,
  rateLimit({ windowMs: 60_000, max: 40 }),
  (req, res) => {
    const q = String(req.body?.query || '').trim();
    const kind = String(req.body?.kind || '') as SearchFeedbackKind;
    if (!q || !['empty', 'wrong', 'confirm', 'correct_pick'].includes(kind)) {
      res.status(400).json({ error: 'query + kind (empty|wrong|confirm|correct_pick) requis' });
      return;
    }
    const out = recordSearchFeedback({
      userId: req.userId!,
      query: q,
      kind,
      wrongVideoId: typeof req.body?.wrongVideoId === 'string' ? req.body.wrongVideoId : undefined,
      correctVideoId:
        typeof req.body?.correctVideoId === 'string'
          ? req.body.correctVideoId
          : typeof req.body?.videoId === 'string'
            ? req.body.videoId
            : undefined,
      title: typeof req.body?.title === 'string' ? req.body.title : undefined,
      artist: typeof req.body?.artist === 'string' ? req.body.artist : undefined,
      note: typeof req.body?.note === 'string' ? req.body.note : undefined,
    });
    res.json(out);
  },
);

/** Indexe likes + goûts biblio dans FTS + hits canoniques (améliore la recherche pour TOUS). */
app.post(
  '/api/search/learn-library',
  accountRequired,
  rateLimit({ windowMs: 60_000, max: 6 }),
  (req, res) => {
    try {
      const liked = getLikedTracks(req.userId!, 400);
      const taste = getLibraryTasteTracks(req.userId!, 200);
      const byId = new Map<string, (typeof liked)[0]>();
      for (const t of [...liked, ...taste]) {
        if (t?.id) byId.set(t.id, t);
      }
      const tracks = [...byId.values()];
      upsertIndexedTracks(tracks);
      indexLibraryTracksAsHits(tracks, 'library');
      res.json({ ok: true, indexed: tracks.length });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  },
);

app.get('/api/admin/search/feedback', requireAdmin, (_req, res) => {
  res.json({ feedback: listSearchFeedback(60) });
});

/** Reconnaissance titre / fredonnement (AudD) → résultats recherche. */
app.post(
  '/api/search/identify',
  accountRequired,
  rateLimit({ windowMs: 60_000, max: 8 }),
  async (req, res) => {
    try {
      const audioBase64 = String(req.body?.audioBase64 || req.body?.audio || '');
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : undefined;
      const mode = req.body?.mode === 'hum' ? 'hum' : 'listen';
      const result = await identifyAudio({
        audioBase64,
        mimeType,
        mode,
        userId: req.userId!,
      });
      if (!result.ok) {
        res.status(422).json(result);
        return;
      }
      if (result.query) addSearchHistory(req.userId!, result.query);
      res.json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: String(err) });
    }
  },
);

app.get('/api/track/:id', accountRequired, async (req, res) => {
  try {
    const tid = p(req.params.id);
    const owned = req.userId ? getOwnedUpload(req.userId, tid) : null;
    if (owned) {
      const { getTrackPayload } = await import('./library/db.js');
      const cached = getTrackPayload(tid);
      if (cached) {
        res.json({
          track: cached,
          streamUrl: `/api/stream/${tid}`,
          cached: true,
          source: 'upload',
        });
        return;
      }
    }
    const { track } = await getTrack(tid);
    // Ne pas écrire l'historique ici : c'est fait dès le play (même partiel)
    res.json({
      track,
      streamUrl: `/api/stream/${track.id}`,
      cached: existsSync(cachePath(track.id)),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** Remplacement synchrone (vidéo morte) — client avant skip pour garder le son. */
app.get('/api/track/:id/replacement', accountRequired, async (req, res) => {
  try {
    const id = p(req.params.id);
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      res.status(400).json({ ok: false, error: 'id invalide' });
      return;
    }
    if (req.userId && getOwnedUpload(req.userId, id)) {
      res.json({ ok: false, deadId: id, upload: true, error: 'fichier local' });
      return;
    }
    const { getReplacementId, findReplacementId } = await import('./media/trackReplacement.js');
    const known = getReplacementId(id);
    if (known) {
      res.json({
        ok: true,
        available: true,
        deadId: id,
        replacementId: known,
        cached: true,
        message: 'Autre adresse audio disponible — lecture possible',
      });
      return;
    }
    const title = typeof req.query.title === 'string' ? req.query.title : undefined;
    const artist = typeof req.query.artist === 'string' ? req.query.artist : undefined;
    const uid = (req as any).userId as string | undefined;
    const replacement = await Promise.race([
      findReplacementId(id, { userId: uid, title, artist }),
      new Promise<string | null>((r) => setTimeout(() => r(null), 2_800)),
    ]);
    if (replacement && replacement !== id) {
      const { enqueueStreamWarm, enqueueDiskWarm } = await import('./media/stream.js');
      enqueueStreamWarm([replacement], uid);
      enqueueDiskWarm([replacement]);
      res.json({
        ok: true,
        available: true,
        deadId: id,
        replacementId: replacement,
        cached: false,
        message: 'Nouveau titre audio trouvé — lecture reprise',
      });
      return;
    }
    res.json({
      ok: true,
      available: false,
      deadId: id,
      replacementId: null,
      message: 'Pas de nouveau titre audio pour l’instant',
    });
  } catch (err) {
    res.status(500).json({ ok: false, available: false, error: String((err as Error).message || err) });
  }
});

/** Clip vidéo pour mode multimédia (même ID ou fallback titre+artiste). */
app.get('/api/track/:id/visual', accountRequired, async (req, res) => {
  try {
    const id = p(req.params.id);
    const title = typeof req.query.title === 'string' ? req.query.title : undefined;
    const artist = typeof req.query.artist === 'string' ? req.query.artist : undefined;
    const durationRaw = req.query.durationSeconds;
    const durationSeconds =
      durationRaw != null && String(durationRaw).trim() !== ''
        ? Number(durationRaw)
        : undefined;
    const refresh = String(req.query.refresh || '') === '1';
    const waitRaw = Number(req.query.wait || 0);
    const waitMs = Number.isFinite(waitRaw) ? waitRaw : 0;
    if (refresh) {
      const { invalidateVisualCache } = await import('./media/visualResolve.js');
      invalidateVisualCache(id);
    }
    const resolved = await resolveVisualVideo(id, {
      title,
      artist,
      durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : undefined,
      upgrade: true,
      waitMs: refresh || waitMs > 0 ? Math.max(waitMs, refresh ? 4_500 : waitMs) : 0,
    });
    res.json({
      ok: true,
      ...resolved,
      streamPath: resolved.visualId
        ? `/api/stream/${resolved.visualId}?type=video`
        : null,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.delete('/api/track/:id/visual', accountRequired, async (req, res) => {
  try {
    const id = p(req.params.id);
    const { invalidateVisualCache } = await import('./media/visualResolve.js');
    invalidateVisualCache(id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post('/api/history', accountRequired, (req, res) => {
  try {
    const body = req.body || {};
    const track = (body.track && typeof body.track === 'object' ? body.track : body) as Track;
    const id = String(track?.id || body.videoId || body.trackId || body.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'track requis' });
      return;
    }
    addHistory(req.userId!, { ...track, id }, { bumpCount: false });
    res.json({ ok: true, history: getHistory(req.userId!, 500) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/history', accountRequired, (req, res) => {
  const kind = req.query?.kind ? String(req.query.kind) : undefined;
  if (kind === 'playlist' || kind === 'album' || kind === 'artist' || kind === 'mix') {
    res.json({ entities: getEntityHistory(req.userId!, 40, kind) });
    return;
  }
  res.json({
    history: getHistory(req.userId!, 500),
    entities: getEntityHistory(req.userId!, 40),
  });
});

app.post('/api/history/entity', accountRequired, (req, res) => {
  try {
    const kind = String(req.body?.kind || '') as 'playlist' | 'album' | 'artist' | 'mix';
    const id = String(req.body?.id || '').trim();
    if (!id || !['playlist', 'album', 'artist', 'mix'].includes(kind)) {
      res.status(400).json({ error: 'id et kind (playlist|album|artist|mix) requis' });
      return;
    }
    recordEntityPlay(req.userId!, {
      id,
      kind,
      title: req.body?.title || req.body?.name,
      name: req.body?.name,
      thumbnails: req.body?.thumbnails,
      artists: req.body?.artists,
      type: req.body?.type || kind,
      covers: req.body?.covers,
    });
    res.json({ ok: true, entities: getEntityHistory(req.userId!, 40) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/history/detailed', accountRequired, (req, res) => {
  res.json({ events: listListenEventsDetailed(req.userId!, 500) });
});

/** Stats écoute jour / 7 j / 30 j — agrégat serveur, appelé à l’ouverture Compte (pas de push). */
app.get('/api/history/stats', accountRequired, (req, res) => {
  res.json({ ok: true, ...listenStatsSummary(req.userId!) });
});

app.post('/api/listen', accountRequired, (req, res) => {
  try {
    const event = String(req.body?.event || 'start') as 'start' | 'progress' | 'complete' | 'skip';
    const trackId = String(req.body?.trackId || '');
    if (!trackId) {
      res.status(400).json({ error: 'trackId requis' });
      return;
    }
    const progressRaw = Number(req.body?.progressPct || 0);
    // Clients envoient parfois 0–1, parfois 0–100
    const progressPct = progressRaw > 0 && progressRaw <= 1 ? progressRaw * 100 : progressRaw;
    recordListenEvent({
      userId: req.userId!,
      trackId,
      event,
      progressPct,
      durationMs: req.body?.durationMs != null ? Number(req.body.durationMs) : undefined,
      seedId: req.body?.seedId ? String(req.body.seedId) : undefined,
    });
    // Remonter dans l’historique : start / complete / écoute partielle (≥5 %)
    if (event === 'start' || event === 'complete' || (event === 'progress' && progressPct >= 5)) {
      const track = (req.body?.track as Track | undefined) || {
        id: trackId,
        title: trackId,
        artists: [],
        thumbnails: [],
        type: 'song' as const,
      };
      addHistory(req.userId!, track, { bumpCount: event === 'complete' });
    }
    const ctx = req.body?.context;
    if (ctx?.id && ctx?.kind && (event === 'start' || event === 'complete')) {
      recordEntityPlay(req.userId!, {
        id: String(ctx.id),
        kind: String(ctx.kind) as 'playlist' | 'album' | 'artist' | 'mix',
        title: ctx.title || ctx.name,
        name: ctx.name,
        thumbnails: ctx.thumbnails,
        artists: ctx.artists,
        type: ctx.type,
        covers: ctx.covers,
      });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/prefs', accountRequired, (req, res) => {
  res.json({
    prefs: getPrefs(req.userId!),
    follows: listFollows(req.userId!),
  });
});

app.put('/api/prefs', accountRequired, (req, res) => {
  const prefs = savePrefs(req.userId!, {
    genres: Array.isArray(req.body?.genres) ? req.body.genres.map(String) : undefined,
    moods: Array.isArray(req.body?.moods) ? req.body.moods.map(String) : undefined,
    moments: Array.isArray(req.body?.moments) ? req.body.moments.map(String) : undefined,
    discoveryBias:
      req.body?.discoveryBias != null ? Number(req.body.discoveryBias) : undefined,
    onboardingDone:
      req.body?.onboardingDone != null ? Boolean(req.body.onboardingDone) : undefined,
    autoplaySuggestions:
      req.body?.autoplaySuggestions != null
        ? Boolean(req.body.autoplaySuggestions)
        : undefined,
  });
  res.json({ prefs });
});

app.post('/api/prefs/onboarding', accountRequired, (req, res) => {
  const prefs = savePrefs(req.userId!, {
    genres: Array.isArray(req.body?.genres) ? req.body.genres.map(String) : [],
    moods: Array.isArray(req.body?.moods) ? req.body.moods.map(String) : [],
    moments: Array.isArray(req.body?.moments) ? req.body.moments.map(String) : [],
    discoveryBias:
      req.body?.discoveryBias != null ? Number(req.body.discoveryBias) : 0.15,
    onboardingDone: true,
  });
  const artists = Array.isArray(req.body?.artists) ? req.body.artists : [];
  for (const a of artists) {
    if (a?.id) followArtist(req.userId!, { id: String(a.id), name: a.name, payload: a });
  }
  res.json({ prefs, follows: listFollows(req.userId!) });
});

app.get('/api/pins', accountRequired, (req, res) => {
  res.json({ pins: listPins(req.userId!) });
  try {
    warmUserPinnedAndHeard(req.userId!);
  } catch {
    /* best-effort */
  }
});

app.post('/api/pins', accountRequired, (req, res) => {
  const kind = String(req.body?.kind || 'song');
  const targetId = String(req.body?.targetId || req.body?.id || '');
  if (!targetId) {
    res.status(400).json({ error: 'targetId requis' });
    return;
  }
  const pins = addPin(req.userId!, kind, targetId, req.body?.payload || req.body);
  res.json({ pins });
});

/**
 * Sync pins multi-appareils.
 * - mode omit / "merge" : upsert (ajouts) — ne pas utiliser au pull forcé
 * - mode "replace" : remplace toute la barre Accès rapide de ce compte
 * Par défaut les clients font GET /api/pins (serveur = vérité au rafraîchissement).
 */
app.post('/api/pins/sync', accountRequired, (req, res) => {
  const raw = Array.isArray(req.body?.pins) ? req.body.pins : Array.isArray(req.body) ? req.body : [];
  const items = raw
    .map((x: unknown) => (x && typeof x === 'object' ? (x as Record<string, unknown>) : null))
    .filter(Boolean) as { kind?: string; targetId?: string; id?: string; payload?: unknown }[];
  const mode = String(req.body?.mode || 'merge').toLowerCase();
  const result =
    mode === 'replace' ? replacePins(req.userId!, items) : mergePins(req.userId!, items);
  res.json({ ok: true, mode: mode === 'replace' ? 'replace' : 'merge', ...result });
});

/** Réordonne l’Accès rapide : ids = target_id dans l’ordre gauche → droite. */
app.put('/api/pins/reorder', accountRequired, (req, res) => {
  const raw = Array.isArray(req.body?.ids)
    ? req.body.ids
    : Array.isArray(req.body?.targetIds)
      ? req.body.targetIds
      : Array.isArray(req.body)
        ? req.body
        : [];
  const ids = raw.map((x: unknown) => String(x || '').trim()).filter(Boolean);
  res.json({ pins: reorderPins(req.userId!, ids) });
});

app.delete('/api/pins/:id', accountRequired, (req, res) => {
  const id = p(req.params.id);
  const byId = listPins(req.userId!).find((x) => x.id === id);
  if (byId) {
    res.json({ pins: removePin(req.userId!, id) });
    return;
  }
  res.json({ pins: removePinByTarget(req.userId!, id) });
});

app.post('/api/artists/:id/follow', accountRequired, (req, res) => {
  followArtist(req.userId!, {
    id: p(req.params.id),
    name: req.body?.name,
    payload: req.body,
  });
  res.json({ ok: true, follows: listFollows(req.userId!) });
});

app.delete('/api/artists/:id/follow', accountRequired, (req, res) => {
  unfollowArtist(req.userId!, p(req.params.id));
  res.json({ ok: true, follows: listFollows(req.userId!) });
});

app.get('/api/reco/home', accountRequired, async (req, res) => {
  try {
    res.json(await homeReco(req.userId!));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/reco/explore', accountRequired, async (req, res) => {
  try {
    res.json(await exploreReco(req.userId!));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/reco/similar/:trackId', accountRequired, async (req, res) => {
  try {
    res.json(await similarForUser(req.userId!, p(req.params.trackId)));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/reco/radio/:category', accountRequired, async (req, res) => {
  try {
    const light =
      req.query.preview === '1' ||
      req.query.preview === 'true' ||
      req.query.light === '1' ||
      req.query.light === 'true';
    const mix = await radioForUser(req.userId!, p(req.params.category), { light });
    res.json({
      ...mix,
      target: mix.target ?? (light ? 12 : MIX_TARGET),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/reco/radios', accountRequired, (_req, res) => {
  res.json({ radios: RADIO_CATEGORIES.map((c) => ({ id: c.id, title: c.title })) });
});

app.post('/api/reco/feedback', accountRequired, (req, res) => {
  const trackId = String(req.body?.trackId || '');
  const verdict = String(req.body?.verdict || '') as 'good' | 'bad';
  if (!trackId || (verdict !== 'good' && verdict !== 'bad')) {
    res.status(400).json({ error: 'trackId et verdict (good|bad) requis' });
    return;
  }
  addRecoFeedback({
    userId: req.userId!,
    trackId,
    seedId: req.body?.seedId ? String(req.body.seedId) : undefined,
    verdict,
    context: req.body?.context ? String(req.body.context) : undefined,
  });
  res.json({ ok: true });
});

app.get('/api/admin/reco', requireAdmin, (_req, res) => {
  res.json(recoAdminStats());
});

app.put('/api/admin/reco/weights', requireAdmin, (req, res) => {
  const mode = String(req.body?.mode || 'radio');
  const w = saveWeights(mode, {
    w_content: Number(req.body?.w_content ?? 0.35),
    w_seq: Number(req.body?.w_seq ?? 0.25),
    w_ctx: Number(req.body?.w_ctx ?? 0.2),
    w_bandit: Number(req.body?.w_bandit ?? 0.1),
    w_satisf: Number(req.body?.w_satisf ?? 0.1),
  });
  res.json({ weights: w, all: listWeights() });
});

app.get('/api/track/:id/upnext', accountRequired, async (req, res) => {
  try {
    // Rapide : upNext YT seulement (pas de similarForUser lourd)
    const tracks = await getUpNext(p(req.params.id));
    res.json({ tracks });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/track/:id/related', accountRequired, async (req, res) => {
  try {
    const fast = String(req.query.fast || '') === '1';
    // fast=1 reste léger ; full=0 force un batch court ; sinon mix précalculé ~200
    const wantFull =
      !fast && String(req.query.full || '') !== '0' && String(req.query.full || '') !== 'false';
    const sim = fast
      ? await similarForUserFast(req.userId!, p(req.params.id))
      : await similarForUser(req.userId!, p(req.params.id), undefined, { full: wantFull });
    const { isMusicPlayableHit } = await import('./reco/searchRank.js');
    const musicOnly = (list: typeof sim.tracks) =>
      (list || []).filter((t) => isMusicPlayableHit(t));
    const ranked = musicOnly(sim.tracks);
    const related = ranked.length ? ranked : musicOnly(sim.related);
    const radio = ranked.length ? ranked : musicOnly(sim.radio);
    res.json({
      tracks: ranked,
      related,
      radio,
      rawRelated: musicOnly(sim.related),
      rawRadio: musicOnly(sim.radio),
      fast,
      cached: 'cached' in sim ? sim.cached : false,
      target: 'target' in sim ? sim.target : undefined,
      generatedAt: 'generatedAt' in sim ? sim.generatedAt : undefined,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/track/:id/lyrics', accountRequired, async (req, res) => {
  try {
    const trackId = p(req.params.id);
    const qTitle = typeof req.query.title === 'string' ? req.query.title : '';
    const qArtist = typeof req.query.artist === 'string' ? req.query.artist : '';
    const force = req.query.refresh === '1' || req.query.force === '1';
    const hints = { title: qTitle, artist: qArtist, forceRefetch: force };
    const pack = (lyrics: Awaited<ReturnType<typeof getLyrics>>, pending = false) => {
      const profile = resolveLyricSync(req.userId!, trackId);
      const onsetMs = Math.abs(Number(lyrics.syncOffsetMs) || 0);
      const learned =
        onsetMs >= 5_000
          ? 0
          : profile.userOffsetMs !== 0
            ? profile.userOffsetMs
            : profile.crowdOffsetMs;
      return {
        ...lyrics,
        pending,
        userOffsetMs: learned,
        crowdOffsetMs: onsetMs >= 5_000 ? 0 : profile.crowdOffsetMs,
        personalOffsetMs: onsetMs >= 5_000 ? 0 : profile.userOffsetMs,
        segments: profile.segments,
        segmentsFromUser: profile.segmentsFromUser,
      };
    };
    const fast = await getLyrics(trackId, { ...hints, fastOnly: true });
    if (fast.lyrics) {
      res.json(pack(fast, false));
      getLyrics(trackId, hints).catch(() => {});
      return;
    }
    const lyricsP = getLyrics(trackId, hints);
    const raced = await Promise.race([
      lyricsP.then((lyrics) => ({ ok: true as const, lyrics })),
      new Promise<{ ok: false }>((resolve) => setTimeout(() => resolve({ ok: false }), 12_000)),
    ]);
    if (!raced.ok) {
      lyricsP.catch(() => {});
      res.json(
        pack(
          {
            lyrics: null,
            timed: null,
            source: null,
            syncOffsetMs: 0,
          },
          true,
        ),
      );
      return;
    }
    res.json(pack(raced.lyrics, false));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/track/:id/lyrics', accountRequired, async (req, res) => {
  try {
    const trackId = p(req.params.id);
    const body = (req.body || {}) as { lyrics?: string; title?: string; artist?: string };
    const saved = saveUserLyrics(
      trackId,
      String(body.lyrics || ''),
      String(body.title || ''),
      String(body.artist || ''),
    );
    if (!saved) {
      res.status(400).json({ error: 'Paroles trop courtes ou invalides' });
      return;
    }
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/track/:id/lyrics/feedback', accountRequired, async (req, res) => {
  try {
    const trackId = p(req.params.id);
    const body = (req.body || {}) as {
      vote?: string;
      title?: string;
      artist?: string;
    };
    const vote = String(body.vote || '').toLowerCase();
    if (vote !== 'correct' && vote !== 'wrong') {
      res.status(400).json({ error: 'vote=correct|wrong requis' });
      return;
    }
    const result = await submitLyricsFeedback(trackId, vote, {
      title: String(body.title || ''),
      artist: String(body.artist || ''),
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/lyric-offsets', accountRequired, (req, res) => {
  res.json({ offsets: listLyricOffsets(req.userId!) });
});

app.put('/api/track/:id/lyric-offset', accountRequired, (req, res) => {
  const trackId = p(req.params.id);
  const body = req.body || {};
  const saved = saveLyricOffset(req.userId!, trackId, {
    offsetMs: Number(body.offsetMs ?? body.offset_ms ?? 0),
    atMs: body.atMs != null ? Number(body.atMs) : body.at_ms != null ? Number(body.at_ms) : null,
    durationMs:
      body.durationMs != null
        ? Number(body.durationMs)
        : body.duration_ms != null
          ? Number(body.duration_ms)
          : null,
    source: typeof body.source === 'string' ? body.source : 'nudge',
  });
  res.json({
    trackId,
    offsetMs: saved.offsetMs,
    crowdOffsetMs: saved.profile.crowdOffsetMs,
    segments: saved.profile.segments,
    segmentsFromUser: saved.profile.segmentsFromUser,
  });
});

app.get('/api/artist/:id', accountRequired, async (req, res) => {
  try {
    res.json(await getArtist(p(req.params.id)));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/artist/:id/radio', accountRequired, async (req, res) => {
  try {
    const wantFull =
      String(req.query.full || '') === '1' || String(req.query.full || '') === 'true';
    const artistId = p(req.params.id);
    const ranked = await artistSimilarForUser(req.userId!, artistId, { full: wantFull });
    const tracks = ranked.tracks.length
      ? ranked.tracks
      : await getArtistRadio(artistId);
    res.json({
      tracks,
      cached: ranked.cached ?? false,
      target: ranked.target ?? (wantFull ? MIX_TARGET : 12),
      generatedAt: ranked.generatedAt,
      preview: !wantFull,
    });
    // Remplit le mix ~200 en fond pour les prochains appels / skips longs
    if (!wantFull && !(ranked.cached && (ranked.target ?? 0) >= MIX_TARGET)) {
      void artistSimilarForUser(req.userId!, artistId, { full: true }).catch((err) => {
        console.warn('[artist-radio] full warm', (err as Error).message);
      });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/artist/:id/songs', accountRequired, async (req, res) => {
  try {
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw) ? limitRaw : undefined;
    res.json(await getArtistSongs(p(req.params.id), { limit }));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/album/:id', accountRequired, async (req, res) => {
  try {
    const id = p(req.params.id);
    let live: { album?: Record<string, unknown>; tracks?: import('./youtube/types.js').Track[] } | null = null;
    try {
      live = await getAlbum(id);
    } catch (err) {
      console.warn('[album] getAlbum KO', id, String((err as Error).message || err).slice(0, 120));
    }
    const { albumFromLibrary, mergeAlbumLiveAndLibrary } = await import('./library/library.js');
    const fromLib = albumFromLibrary(req.userId!, id);
    const merged = mergeAlbumLiveAndLibrary(live, fromLib);
    if (merged && merged.tracks.length) {
      const weak = merged.tracks.filter((t) => isWeakTitle(t.title, t.id)).length;
      if (weak) {
        try {
          merged.tracks = await hydrateTracks(merged.tracks, { limit: 24, concurrency: 2 });
        } catch {
          /* titres biblio déjà là */
        }
      }
      res.json(merged);
      return;
    }
    res.status(502).json({ error: 'Album introuvable (YouTube + biblio)' });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/album/:id/radio', accountRequired, async (req, res) => {
  try {
    const wantFull =
      String(req.query.full || '') === '1' || String(req.query.full || '') === 'true';
    const albumId = p(req.params.id);
    const ranked = await albumSimilarForUser(req.userId!, albumId, { full: wantFull });
    const tracks = ranked.tracks.length
      ? ranked.tracks
      : await getAlbumRadio(albumId);
    res.json({
      tracks,
      cached: ranked.cached ?? false,
      target: ranked.target ?? (wantFull ? MIX_TARGET : 12),
      generatedAt: ranked.generatedAt,
      preview: !wantFull,
    });
    if (!wantFull && !(ranked.cached && (ranked.target ?? 0) >= MIX_TARGET)) {
      void albumSimilarForUser(req.userId!, albumId, { full: true }).catch((err) => {
        console.warn('[album-radio] full warm', (err as Error).message);
      });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/playlist/:id', accountRequired, async (req, res) => {
  try {
    const id = p(req.params.id);
    // Playlists perso / J'aime : servir depuis la biblio (pas YouTube browse)
    const local = listPlaylists(req.userId!).find((x) => x.id === id);
    if (local) {
      res.json({
        playlist: {
          id: local.id,
          title: local.name,
          name: local.name,
          description: local.description || '',
          thumbnails: local.coverUrl
            ? [{ url: local.coverUrl, width: 120, height: 120 }]
            : [],
        },
        tracks: local.tracks || [],
      });
      return;
    }
    res.json(await getPlaylist(id));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/stream/:id/url', (req, res, next) => {
  if (isHomeStreamRelay(req)) {
    void handleStreamUrl(req, res);
    return;
  }
  authRequired(req, res, () => {
    void handleStreamUrl(req, res);
  });
});

app.post('/api/stream/warm', accountRequired, (req, res) => {
  void handleStreamWarm(req, res);
});

app.get('/api/stream/:id', (req, res, next) => {
  if (isHomeStreamRelay(req)) {
    void handleStream(req, res);
    return;
  }
  authRequired(req, res, () => {
    void handleStream(req, res);
  });
});

app.post('/api/download/:id', accountRequired, async (req, res) => {
  try {
    let id = p(req.params.id);
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      res.status(400).json({ error: 'ID invalide' });
      return;
    }
    // Extended mort → original (même seed que like/biblio) pour warm + ack.
    try {
      const { getReplacementId } = await import('./media/trackReplacement.js');
      const repl = getReplacementId(id);
      if (repl) id = repl;
    } catch {
      /* ignore */
    }
    // Client mobile a déjà le fichier local : ack rapide sans re-télécharger via yt-dlp
    if (String(req.query.ack || req.body?.ack || '') === '1') {
      markDownloaded(req.userId!, id);
      res.json({ ok: true, ack: true, trackId: id });
      return;
    }
    enqueueListHeadWarm([id], { front: true });
    if (isPlaybackHot(90_000)) {
      res.json({ ok: true, queued: 'prefix', streamUrl: `/api/stream/${id}`, trackId: id });
      return;
    }
    enqueueNextDiskWarm([id]);
    res.json({ ok: true, queued: true, streamUrl: `/api/stream/${id}`, trackId: id });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** Membership playlists pour un titre — prioritaire / rapide (avant affichage sheet). */
app.get('/api/library/playlists/containing/:trackId', accountRequired, (req, res) => {
  try {
    const trackId = p(req.params.trackId);
    res.json({ playlistIds: playlistIdsContainingTrack(req.userId!, trackId) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** J’aime / biblio / album — SQL immédiat (ne pas attendre GET /api/library). */
app.get('/api/library/contains', accountRequired, (req, res) => {
  try {
    const trackId = String(req.query.trackId || '').trim();
    const albumId = String(req.query.albumId || '').trim();
    res.json(libraryMembership(req.userId!, trackId || undefined, albumId || undefined));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

function librarySongIds(lib: { songs?: Array<{ id?: string }>; liked?: Array<{ id?: string }>; history?: Array<{ id?: string }> }): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of [...(lib.songs || []), ...(lib.liked || []), ...(lib.history || [])]) {
    const id = String(t?.id || '');
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= 20) break;
  }
  return out;
}

/**
 * Têtes Aléatoire biblio (plusieurs centaines) — rotation ~30 min, ou fresh=1.
 * La liste part tout de suite ; le warm disque reste sériel.
 */
app.get('/api/library/shuffle-heads', accountRequired, (req, res) => {
  try {
    const warm = String(req.query.warm || '1') !== '0';
    const scope = String(req.query.scope || 'all') === 'recent' ? 'recent' : 'all';
    const fresh = String(req.query.fresh || '') === '1';
    const result = getShuffleHeads(req.userId!, { warm, scope, fresh });
    res.json(result);
    if (warm && result.ids?.length) {
      ensurePlayableQueueAhead(result.ids.slice(0, 8), { userId: req.userId! });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/library/shuffle-heads/refresh', accountRequired, (req, res) => {
  try {
    invalidateShuffleHeads(req.userId!);
    const scope = String(req.query.scope || req.body?.scope || 'all') === 'recent' ? 'recent' : 'all';
    const result = getShuffleHeads(req.userId!, { warm: true, scope });
    res.json(result);
    if (result.ids?.length) {
      ensurePlayableQueueAhead(result.ids.slice(0, 8), { userId: req.userId! });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/**
 * 10–20 premiers titres d’une liste (Tout lire A–Z / récents / aimés / file affichée).
 * Préfixe .m4a 256–512 Ko sur le VPS, mis à jour par compte.
 */
app.get('/api/library/list-heads', accountRequired, (req, res) => {
  try {
    const raw = String(req.query.scope || 'az');
    const scope = raw === 'recent' || raw === 'liked' ? raw : 'az';
    const warm = String(req.query.warm || '1') !== '0';
    const heads = getListHeads(req.userId!, scope, { warm });
    res.json(heads);
    if (warm && heads.ids?.length) {
      ensurePlayableQueueAhead(heads.ids.slice(0, 20), { userId: req.userId! });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/library/list-heads', accountRequired, (req, res) => {
  try {
    const raw = (req.body as { ids?: unknown } | undefined)?.ids;
    const ids = Array.isArray(raw) ? raw.map((x) => String(x)) : [];
    const remembered = rememberVisibleListHeads(req.userId!, ids);
    res.json(remembered);
    if (remembered.ids?.length) {
      ensurePlayableQueueAhead(remembered.ids.slice(0, 20), { userId: req.userId! });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/library', accountRequired, async (req, res) => {
  try {
    // light=1 : payload réduit (10–40 titres) pour 1ʳᵉ peinture mobile
    const light = String(req.query.light || '') === '1';
    if (light) {
      const lim = Math.max(10, Math.min(40, Number(req.query.limit) || 12));
      const lightLib = getLibraryLight(req.userId!, lim);
      res.json(lightLib);
      scheduleLibraryRepair(req.userId!);
      scheduleUserTasteWarm(req.userId!, [], { disk: 8 });
      warmUserListHeads(req.userId!);
      ensurePlayableQueueAhead(librarySongIds(lightLib), { userId: req.userId! });
      return;
    }
    // Réponse immédiate — repair méta / albums en fond (E4 : ne plus bloquer 2–3 s)
    const library = getFullLibrary(req.userId!);
    res.json(library);
    scheduleLibraryRepair(req.userId!);
    scheduleUserTasteWarm(req.userId!, [], { disk: 8 });
    warmUserListHeads(req.userId!);
    ensurePlayableQueueAhead(librarySongIds(library), { userId: req.userId! });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/library/repair-meta', accountRequired, async (req, res) => {
  try {
    res.json(await repairLibraryTrackMeta(req.userId!));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** Réparer un titre mort : re-résout Innertube (songs) + upsert canonique. */
app.post('/api/library/repair-playability', accountRequired, async (req, res) => {
  try {
    const videoId = String((req.body as { videoId?: string } | undefined)?.videoId || '');
    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      res.status(400).json({ ok: false, error: 'videoId invalide' });
      return;
    }
    triggerOnDemandRecover(videoId);
    const summary = await runPlayabilitySweep({
      ids: [videoId],
      limit: 1,
      userId: req.userId!,
      concurrency: 1,
      sleepMs: 0,
    });
    res.json({ ok: true, forceUpdate: false, ...summary });
  } catch (err) {
    res.status(500).json({ ok: false, error: String((err as Error).message || err) });
  }
});

app.post('/api/library/like', accountRequired, (req, res) => {
  try {
    const track = req.body as Track;
    if (!track?.id) {
      res.status(400).json({ error: 'track requis' });
      return;
    }
    // Pas de getFullLibrary : réponse légère (like UI instantanée côté client)
    const result = toggleLikeTrack(req.userId!, track);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** Enregistrer / retirer un titre de la biblio (sans toucher aux J’aime). */
app.post('/api/library/songs', accountRequired, (req, res) => {
  try {
    const track = req.body as Track;
    if (!track?.id) {
      res.status(400).json({ error: 'track requis' });
      return;
    }
    if (!/^[a-zA-Z0-9_-]{11}$/.test(String(track.id))) {
      res.status(400).json({ error: 'id titre invalide' });
      return;
    }
    // Pas de getFullLibrary (évite timeout / cancel Compose « coroutine scope left »)
    const result = toggleLibraryTrack(req.userId!, track);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/api/library/songs/:id', accountRequired, (req, res) => {
  removeLibraryTrack(req.userId!, p(req.params.id));
  res.json({ ok: true, saved: false });
});

app.post('/api/library/like-playlist', accountRequired, (req, res) => {
  try {
    res.json({
      ...toggleLikePlaylist(req.userId!, req.body),
      library: getFullLibrary(req.userId!),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/library/albums', accountRequired, async (req, res) => {
  try {
    const result = await saveAlbumWithTracks(req.userId!, req.body || {});
    res.json({
      album: result.album,
      tracksAdded: result.tracksAdded,
      tracksTotal: result.tracksTotal,
      library: getFullLibrary(req.userId!),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/** Backfill : injecte les titres de tous les albums déjà en biblio. */
app.post('/api/library/albums/expand-tracks', accountRequired, async (req, res) => {
  try {
    const result = await expandLibraryAlbumTracks(req.userId!);
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/api/library/albums/:id', accountRequired, (req, res) => {
  const result = removeAlbum(req.userId!, p(req.params.id));
  res.json({ ok: true, ...result, library: getFullLibrary(req.userId!) });
});

app.post('/api/library/artists', accountRequired, async (req, res) => {
  try {
    const result = await saveArtistWithTracks(req.userId!, req.body || {});
    res.json({
      artist: result.artist,
      tracksAdded: result.tracksAdded,
      tracksTotal: result.tracksTotal,
      library: getFullLibrary(req.userId!),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/api/library/artists/:id', accountRequired, (req, res) => {
  removeArtist(req.userId!, p(req.params.id));
  res.json({ ok: true, library: getFullLibrary(req.userId!) });
});

app.post('/api/library/mixes', accountRequired, async (req, res) => {
  try {
    const id = String(req.body?.id || '').trim();
    const title = String(req.body?.title || 'Mix').trim() || 'Mix';
    let tracks = Array.isArray(req.body?.tracks) ? req.body.tracks : [];
    let covers = Array.isArray(req.body?.covers) ? req.body.covers : [];
    if (!tracks.length && id) {
      const mix = await radioForUser(req.userId!, id, { light: true });
      tracks = mix.tracks || [];
    }
    if (!covers.length) covers = tracks.slice(0, 4);
    const saved = saveMix(req.userId!, { id, title, tracks, covers });
    res.json({ mix: saved, saved: true, library: getFullLibrary(req.userId!) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/api/library/mixes/:id', accountRequired, (req, res) => {
  removeMix(req.userId!, p(req.params.id));
  res.json({ ok: true, library: getFullLibrary(req.userId!) });
});

app.get('/api/library/mixes/:id/saved', accountRequired, (req, res) => {
  res.json({ saved: isMixSaved(req.userId!, p(req.params.id)) });
});

app.post('/api/library/playlists', accountRequired, (req, res) => {
  try {
    const name = String(req.body?.name || '').trim() || 'Nouvelle playlist';
    res.json(createPlaylist(req.userId!, name, String(req.body?.description || '')));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/library/playlists/:id', accountRequired, (req, res) => {
  try {
    const pl = listPlaylists(req.userId!).find((x) => x.id === p(req.params.id));
    if (!pl) {
      res.status(404).json({ error: 'Playlist introuvable' });
      return;
    }
    res.json(pl);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.patch('/api/library/playlists/:id', accountRequired, (req, res) => {
  try {
    res.json(updatePlaylist(req.userId!, p(req.params.id), req.body || {}));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/api/library/playlists/:id', accountRequired, (req, res) => {
  try {
    deletePlaylist(req.userId!, p(req.params.id));
    res.json({ ok: true, library: getFullLibrary(req.userId!) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post('/api/library/playlists/:id/tracks', accountRequired, async (req, res) => {
  try {
    res.json(await addToPlaylist(req.userId!, p(req.params.id), req.body as Track));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/api/library/playlists/:id/tracks/:trackId', accountRequired, (req, res) => {
  try {
    res.json(removeFromPlaylist(req.userId!, p(req.params.id), p(req.params.trackId)));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.put('/api/library/playlists/:id/reorder', accountRequired, (req, res) => {
  try {
    res.json(reorderPlaylist(req.userId!, p(req.params.id), (req.body?.trackIds || []) as string[]));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post(
  '/api/import/file',
  accountRequired,
  rateLimit({ windowMs: 15 * 60_000, max: 20 }),
  async (req, res) => {
    try {
      const raw = req.body;
      const buf = Buffer.isBuffer(raw)
        ? raw
        : raw instanceof Uint8Array
          ? Buffer.from(raw)
          : Buffer.alloc(0);
      const filename = String(
        req.query.filename || req.headers['x-filename'] || req.headers['x-file-name'] || '',
      ).trim();
      const title = String(req.query.title || req.headers['x-track-title'] || '').trim();
      const artist = String(req.query.artist || req.headers['x-track-artist'] || '').trim();
      const mime = String(req.headers['content-type'] || 'audio/mpeg')
        .split(';')[0]
        .trim();
      if (mime.toLowerCase().includes('multipart/')) {
        res.status(400).json({
          error: 'Envoie le fichier en binaire (Content-Type: audio/mpeg), pas en multipart',
        });
        return;
      }
      const result = await importLocalAudioFile(req.userId!, {
        buffer: buf,
        filename: filename || undefined,
        mime,
        title: title || undefined,
        artist: artist || undefined,
      });
      res.json({ ...result, library: getFullLibrary(req.userId!) });
    } catch (err) {
      const msg = String((err as Error).message || err);
      const code = /trop (petit|lourd)|Seuls les|Limite atteinte|Compte requis/i.test(msg)
        ? 400
        : 500;
      res.status(code).json({ error: msg });
    }
  },
);

app.post('/api/import', accountRequired, async (req, res) => {
  try {
    const kind = req.body?.kind as 'track' | 'album' | 'artist' | 'playlist' | undefined;
    const id = req.body?.id as string | undefined;
    const input = String(req.body?.url || req.body?.query || '').trim();
    if (kind && id) {
      const result = await importByKind(req.userId!, kind, id, req.body?.options);
      res.json({ ...result, library: getFullLibrary(req.userId!) });
      return;
    }
    if (!input) {
      res.status(400).json({ error: 'url, query ou kind+id requis' });
      return;
    }
    const result = await importByQueryOrUrl(req.userId!, input, req.body?.options);
    res.json({ ...result, library: getFullLibrary(req.userId!) });
  } catch (err) {
    res.status(500).json({ error: String((err as Error).message || err) });
  }
});

app.get('/api/ytm/status', authRequired, (req, res) => {
  if (req.user?.isGuest) {
    res.status(400).json({ error: 'Crée un compte pour lier YouTube Music' });
    return;
  }
  res.json({
    account: overlayYtmSync(req.userId!, getYtmAccountPublic(req.userId!)),
    oauth: getYtmOauthStatus(req.userId!),
  });
});

app.post('/api/ytm/connect/cookie', authRequired, (req, res) => {
  try {
    if (req.user?.isGuest) {
      res.status(400).json({ error: 'Crée un compte pour lier YouTube Music' });
      return;
    }
    clearYtmSession(req.userId!);
    const rawCookie = String(req.body?.cookie || '');
    saveYtmCookie(req.userId!, rawCookie);
    console.info(
      '[ytm] cookie saved',
      req.userId,
      'keys=',
      ytmCookieKeySummary(rawCookie),
      'len=',
      rawCookie.length,
    );
    res.json({ ok: true, account: overlayYtmSync(req.userId!, getYtmAccountPublic(req.userId!)) });
  } catch (err) {
    const rawCookie = String(req.body?.cookie || '');
    console.warn(
      '[ytm] connect/cookie 400',
      req.userId,
      String((err as Error).message || err),
      'keys=',
      ytmCookieKeySummary(rawCookie),
    );
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.post('/api/ytm/connect/oauth', authRequired, async (req, res) => {
  try {
    if (req.user?.isGuest) {
      res.status(400).json({ error: 'Crée un compte pour lier YouTube Music' });
      return;
    }
    const started = await startYtmDeviceOauth(req.userId!);
    res.json({ ok: true, ...started });
  } catch (err) {
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.get('/api/ytm/oauth/status', authRequired, (req, res) => {
  res.json(getYtmOauthStatus(req.userId!));
});

app.post('/api/ytm/sync', authRequired, async (req, res) => {
  try {
    if (req.user?.isGuest) {
      res.status(400).json({ error: 'Crée un compte pour synchroniser' });
      return;
    }
    const creds = getYtmCredentials(req.userId!);
    if (!creds?.cookie) {
      res.status(400).json({
        error: 'Cookies YouTube Music requis. Reconnecte Google dans l’app.',
      });
      return;
    }
    const job = startYtmSyncJob(req.userId!);
    res.json({
      ok: true,
      running: !job.done,
      account: overlayYtmSync(req.userId!, getYtmAccountPublic(req.userId!)),
    });
  } catch (err) {
    console.warn('[ytm] sync 400', req.userId, String((err as Error).message || err));
    res.status(400).json({ error: String((err as Error).message || err) });
  }
});

app.delete('/api/ytm/disconnect', authRequired, (req, res) => {
  clearYtmSession(req.userId!);
  clearYtmSyncJob(req.userId!);
  disconnectYtm(req.userId!);
  res.json({ ok: true, account: getYtmAccountPublic(req.userId!) });
});

app.get('/api/offline', accountRequired, handleOfflineStatus);
app.get('/api/offline/downloads', accountRequired, (req, res) => {
  res.json({ downloads: listDownloads(req.userId!) });
});
app.post('/api/offline/start', accountRequired, async (req, res) => {
  try {
    const kind = String(req.body?.kind || 'playlist') as 'album' | 'playlist' | 'artist' | 'liked';
    const targetId = String(req.body?.targetId || 'liked');
    res.json(await startOfflineCollection(req.userId!, kind, targetId));
  } catch (err) {
    res.status(500).json({ error: String((err as Error).message || err) });
  }
});

app.get('/api/session', accountRequired, (req, res) => {
  const deviceId = String(req.headers['x-device-id'] || '');
  if (deviceId) {
    touchHttpDevice(req.userId!, {
      id: deviceId,
      name: String(req.headers['x-device-name'] || 'Android'),
      type: 'mobile',
      canPlay: true,
    });
  }
  res.json(getHubPublic(req.userId!));
});

app.post('/api/session/device', accountRequired, (req, res) => {
  const id = String(req.body?.deviceId || req.headers['x-device-id'] || '');
  res.json(
    touchHttpDevice(req.userId!, {
      id,
      name: String(req.body?.name || req.headers['x-device-name'] || 'Appareil'),
      type: (req.body?.deviceType || 'mobile') as 'web' | 'mobile' | 'desktop' | 'tv',
      canPlay: req.body?.canPlay !== false,
    }),
  );
});

app.post('/api/session/active', accountRequired, (req, res) => {
  const targetId = String(req.body?.targetId || '');
  res.json(setActiveDeviceHttp(req.userId!, targetId));
});

app.post('/api/session/transfer', accountRequired, (req, res) => {
  const targetId = String(req.body?.targetId || '');
  res.json(transferPlaybackHttp(req.userId!, targetId, req.body?.state || undefined));
});

app.put('/api/session/state', accountRequired, (req, res) => {
  try {
    const deviceId = String(req.headers['x-device-id'] || req.body?.deviceId || '');
    if (deviceId) {
      touchHttpDevice(req.userId!, {
        id: deviceId,
        name: String(req.headers['x-device-name'] || req.body?.deviceName || 'Appareil'),
        type: 'mobile',
        canPlay: true,
      });
    }
    res.json(
      publishPlaybackState(req.userId!, req.body || {}, {
        deviceId,
        force: Boolean(req.body?.force || req.query.force),
      }),
    );
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

const clientDist = join(ROOT, 'web', 'dist');
const huberaLanding = join(ROOT, 'web', 'hubera-landing.html');
if (existsSync(clientDist)) {
  app.get('/', (req, res, next) => {
    if (existsSync(huberaLanding)) {
      res.type('html');
      res.sendFile(huberaLanding);
      return;
    }
    next();
  });
  app.get('/app', (_req, res) => {
    res.sendFile(join(clientDist, 'index.html'));
  });
  app.use(
    express.static(clientDist, {
      setHeaders(res, filePath) {
        const base = filePath.replace(/\\/g, '/').split('/').pop() || '';
        if (
          base === 'index.html' ||
          base === 'sw.js' ||
          base === 'registerSW.js' ||
          base === 'manifest.webmanifest' ||
          base === 'refresh.html'
        ) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    }),
  );
  // Ne jamais servir le SPA pour /api ou well-known (sinon 200 HTML sur routes API manquantes)
  app.get(/.*/, (req, res) => {
    const p = req.path || '';
    if (p.startsWith('/api/') || p.startsWith('/.well-known/') || p.startsWith('/ws')) {
      res.status(404).json({ error: 'not found', path: p });
      return;
    }
    res.sendFile(join(clientDist, 'index.html'));
  });
}

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

async function resolveWsUser(req: import('node:http').IncomingMessage) {
  const url = new URL(req.url || '', 'http://localhost');
  const token = url.searchParams.get('token') || '';
  const deviceHint = url.searchParams.get('device') || '';

  if (token) {
    try {
      const user = await verifyToken(token);
      return { userId: user.id, name: user.name };
    } catch {
      /* fallthrough */
    }
  }

  if (!authAllowGuest()) {
    throw new Error('Authentification requise');
  }

  const device =
    deviceHint ||
    createHash('sha256')
      .update(req.socket.remoteAddress || 'local')
      .digest('hex')
      .slice(0, 24);
  const email = `guest-${device}@local.ytmusic`;
  let user = findUserByEmail(email);
  if (!user) {
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(randomBytes(8).toString('hex'), salt, 64).toString('hex');
    user = createUser({ email, name: 'Invité', passwordHash: `${salt}:${hash}` });
  }
  return { userId: user.id, name: publicUser(user).name };
}

wss.on('connection', (ws, req) => {
  void (async () => {
    try {
      const { userId, name } = await resolveWsUser(req);
      ws.on('message', (data) => {
        handleSessionMessage(userId, ws, String(data), { defaultName: name });
      });
      ws.on('close', () => detachSocket(ws));
      ws.on('error', () => detachSocket(ws));
      ws.send(JSON.stringify({ type: 'hello', userId }));
    } catch {
      ws.close(4401, 'auth required');
    }
  })();
});

/** Un setHeader tardif (stream fallback) ne doit plus tuer toute l’API → 502 Vite. */
process.on('uncaughtException', (err) => {
  const code = (err as NodeJS.ErrnoException).code;
  if (code === 'ERR_HTTP_HEADERS_SENT') {
    console.error('[soft-fatal] ERR_HTTP_HEADERS_SENT — process conservé:', err.message);
    return;
  }
  // Double démarrage API (ensure-api / nohup) — pas un crash produit, pas de mail fatal.
  if (code === 'EADDRINUSE') {
    console.error(
      `[soft-fatal] EADDRINUSE :${(err as NodeJS.ErrnoException).port || PORT} — instance déjà UP, sortie silencieuse`,
    );
    process.exit(0);
  }
  console.error('[fatal] uncaughtException', err);
  try {
    const id = insertTelemetry({
      env: getAppEnv(),
      level: 'fatal',
      kind: 'server.uncaughtException',
      message: String(err?.message || err),
      stack: err?.stack,
      meta: { code },
    });
    void import('./platform/telemetryAlert.js').then(({ maybeAlertTelemetryError }) =>
      maybeAlertTelemetryError({
        id,
        env: getAppEnv(),
        level: 'fatal',
        kind: 'server.uncaughtException',
        message: String(err?.message || err),
        stack: err?.stack,
        meta: { code },
      }),
    );
  } catch (e) {
    console.error('[fatal] telemetry insert failed', e);
  }
  // Laisse le temps d’envoyer le mail avant exit
  setTimeout(() => process.exit(1), 1500);
});
process.on('unhandledRejection', (rejected) => {
  const err = rejected instanceof Error ? rejected : new Error(String(rejected));
  // Client a coupé le flux (curl/tests/Exo abort) → yt-dlp SIGTERM → exit null : pas d’alerte mail
  // Range EOF disque déjà géré (416) — anciennes races / start===size ne doivent plus spammer.
  if (
    /yt-dlp exit null|yt-dlp first-byte timeout|yt-dlp -g timeout|ERR_OUT_OF_RANGE|start" is out of range|start is out of range|must be <= "end"|must be <= 'end'/i.test(
      err.message,
    )
  ) {
    return;
  }
  const trackIdFromErr = (() => {
    const tagged = (err as { trackId?: unknown }).trackId;
    if (typeof tagged === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(tagged)) return tagged;
    const blob = `${err.message}\n${err.stack || ''}`;
    const m =
      /\[stream\s+([a-zA-Z0-9_-]{11})\]/.exec(blob) ||
      /\/api\/stream\/([a-zA-Z0-9_-]{11})\b/.exec(blob) ||
      /\bid=([a-zA-Z0-9_-]{11})\b/.exec(blob) ||
      /\bvideoId[=: ]([a-zA-Z0-9_-]{11})\b/.exec(blob) ||
      /\/cache\/([a-zA-Z0-9_-]{11})\.(?:m4a|mp4|part)\b/.exec(blob);
    return m?.[1];
  })();
  const shortReason = err.message.replace(/\s+/g, ' ').trim().slice(0, 160);
  console.error('[unhandledRejection]', trackIdFromErr || 'sans-id', shortReason);
  try {
    const meta = { reason: shortReason, ...(trackIdFromErr ? { trackId: trackIdFromErr } : {}) };
    const id = insertTelemetry({
      env: getAppEnv(),
      level: 'error',
      kind: 'server.unhandledRejection',
      message: err.message,
      stack: err.stack,
      meta,
    });
    void import('./platform/telemetryAlert.js').then(({ maybeAlertTelemetryError }) =>
      maybeAlertTelemetryError({
        id,
        env: getAppEnv(),
        level: 'error',
        kind: 'server.unhandledRejection',
        message: err.message,
        stack: err.stack,
        meta,
      }),
    );
  } catch {
    /* ignore */
  }
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[soft-fatal] listen EADDRINUSE 0.0.0.0:${PORT} — API déjà en écoute, pas de mail fatal`,
    );
    process.exit(0);
  }
  console.error('[fatal] server.listen', err);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  try {
    syncSeedCredentials();
  } catch (err) {
    console.error('[auth] seed sync', err);
  }
  console.log(`Hubera Music API → http://localhost:${PORT}`);
  console.log(`Hubera Music LAN → http://0.0.0.0:${PORT} (toutes interfaces)`);
  console.log(`Hubera Music WS  → ws://localhost:${PORT}/ws`);
  startLibraryHealthScan();
  startPlayabilitySweep();
  startGlobalTasteWarmScheduler();
  startPlaybackDigestScheduler();
  startLibraryWarmSweep();
  void import('./media/trackAtlas.js')
    .then((m) => m.startTrackAtlas())
    .catch((err) => console.warn('[atlas] import KO', String((err as Error).message || err).slice(0, 80)));
  void import('./youtube/youtubeProxy.js')
    .then((m) => {
      m.startYoutubeProxyBackgroundRefresh();
      return m.ensureYoutubeProxyPool(true);
    })
    .then(() => console.log('[youtubeProxy] pool warm OK'))
    .catch((err) =>
      console.warn('[youtubeProxy] pool warm KO', String((err as Error).message || err).slice(0, 80)),
    );
});
