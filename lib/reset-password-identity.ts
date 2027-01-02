type UnboundPhase='checking'|'unavailable'|'invalidated';
type BoundPhase='ready'|'signing-out'|'signed-out'|'saved-signout-error';
export type ResetIdentity =
 | {[P in UnboundPhase]:{phase:P}}[UnboundPhase]
 | {[P in BoundPhase]:{phase:P;actorId:string}}[BoundPhase];

export function observeResetIdentity(current:ResetIdentity,actorId:string|null,event:string):ResetIdentity{
 if(current.phase==='invalidated'||current.phase==='saved-signout-error')return current;
 if(current.phase==='checking'||current.phase==='unavailable')return actorId?{phase:'ready',actorId}:{phase:'unavailable'};
 if(current.phase==='signed-out')return actorId?{phase:'invalidated'}:current;
 if(current.phase==='signing-out'&&event==='SIGNED_OUT'&&!actorId)return {phase:'signed-out',actorId:current.actorId};
 // A bound form must never silently transfer to another account, including
 // signing out and then signing back in to the same account.
 if(actorId!==current.actorId)return {phase:'invalidated'};
 return current;
}
export function resetActorMatches(context:ResetIdentity,verifiedId:string|null){
 return context.phase==='ready'&&Boolean(verifiedId)&&context.actorId===verifiedId;
}
