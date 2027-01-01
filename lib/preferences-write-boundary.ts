import { NOTIFICATION_TYPES, type NotificationPrefs, type PrivacyPrefs } from './preferences';

type PreferencesPatch = { notifications?: NotificationPrefs; privacy?: PrivacyPrefs };
type RecordValue = Record<string, unknown>;

function record(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function own(value: RecordValue, key: string) { return Object.prototype.hasOwnProperty.call(value,key); }
function onlyKeys(value: RecordValue, allowed: readonly string[]) {
  return Object.keys(value).every(key=>allowed.includes(key));
}
function isNotificationValue(value: unknown): value is NotificationPrefs {
  if (!record(value) || !own(value,'types') || !record(value.types)) return false;
  const types=value.types;
  return NOTIFICATION_TYPES.every(key=>own(types,key)&&typeof types[key]==='boolean');
}
function isPrivacyValue(value: unknown): value is PrivacyPrefs {
  return record(value)&&own(value,'profileVisibility')&&(value.profileVisibility==='members'||value.profileVisibility==='everyone');
}

/** Validate a complete submitted setting group; unlike legacy read normalization, invalid input must not reset privacy. */
export function parsePreferencesWrite(value: unknown): PreferencesPatch | null {
  if (!record(value) || !onlyKeys(value,['notifications','privacy']) || Object.keys(value).length===0) return null;
  const patch:PreferencesPatch={};
  if (own(value,'notifications')) {
    if (!isNotificationValue(value.notifications) || !onlyKeys(value.notifications as unknown as RecordValue,['types']) ||
        !onlyKeys(value.notifications.types,NOTIFICATION_TYPES)) return null;
    patch.notifications={types:{
      comment:value.notifications.types.comment,like:value.notifications.types.like,
      follow:value.notifications.types.follow,message:value.notifications.types.message,
    }};
  }
  if (own(value,'privacy')) {
    if (!isPrivacyValue(value.privacy) || !onlyKeys(value.privacy as unknown as RecordValue,['profileVisibility'])) return null;
    patch.privacy={profileVisibility:value.privacy.profileVisibility};
  }
  return patch;
}

/** Verify returned persisted values directly, never by normalizing a missing or malformed row into defaults. */
export function preferencesWriteVerified(row: unknown, expectedUserId: string, patch: PreferencesPatch): boolean {
  if (!record(row) || row.id!==expectedUserId) return false;
  if(patch.notifications){
    const actual=row.notification_prefs;
    if(!isNotificationValue(actual))return false;
    if(!NOTIFICATION_TYPES.every(key=>actual.types[key]===patch.notifications!.types[key]))return false;
  }
  if(patch.privacy){
    if(!isPrivacyValue(row.privacy_prefs)||row.privacy_prefs.profileVisibility!==patch.privacy.profileVisibility)return false;
  }
  return true;
}
