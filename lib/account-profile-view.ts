/**
 * A hydrated profile can lag behind the active session. Only its matching,
 * resolved account may supply display names, avatars or staff UI indicators.
 * This is a presentation boundary, not server authorization.
 */
export function accountProfileForView<T extends {id:string}>(
  userId:string|null|undefined,
  profile:T|null|undefined,
  loading:boolean
):T|null{
  if(loading||!userId||!profile||profile.id!==userId)return null;
  return profile;
}
