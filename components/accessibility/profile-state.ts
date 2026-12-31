import type { FontSize, ReadingFont } from '@/components/providers/accessibility-provider';

export type DisabilityProfileId = 'standard' | 'vision' | 'hearing' | 'neuro' | 'motor';

export interface ProfileState {
  highContrast: boolean;
  fontSize: FontSize;
  dyslexicFont: boolean;
  readingRuler: boolean;
  largeCursor: boolean;
  audioGuide: boolean;
  reducedMotion: boolean;
  visualAlerts: boolean;
}

/**
 * Finds the quick profile that matches the current settings, so its button shows as pressed.
 */
export function detectProfile(state: ProfileState): DisabilityProfileId {
  if (state.highContrast && state.fontSize === 'xl') return 'vision';
  if (state.dyslexicFont || state.readingRuler) return 'neuro';
  if (state.reducedMotion) return 'motor';
  if (state.visualAlerts) return 'hearing';
  return 'standard';
}

/**
 * Returns the settings that switch one quick profile off again. The standard profile has nothing to switch off.
 */
export function profileOffSettings(id: DisabilityProfileId): Partial<ProfileState> & { readingFont?: ReadingFont } {
  switch (id) {
    case 'vision':
      return { highContrast: false, fontSize: 'md', largeCursor: false, audioGuide: false };
    case 'hearing':
      return { visualAlerts: false };
    case 'neuro':
      return { dyslexicFont: false, readingFont: 'default', readingRuler: false, fontSize: 'md', reducedMotion: false };
    case 'motor':
      return { reducedMotion: false, fontSize: 'md', largeCursor: false };
    default:
      return {};
  }
}

/** More than one disability profile can be active at once. Manual custom
 * preferences are not mislabelled as Standard or another single profile. */
export function matchingProfiles(state:ProfileState):Exclude<DisabilityProfileId,'standard'>[]{
 const matches:Exclude<DisabilityProfileId,'standard'>[]=[];
 if(state.highContrast&&state.fontSize==='xl'&&state.largeCursor&&state.audioGuide)matches.push('vision');
 if(state.visualAlerts)matches.push('hearing');
 if(state.dyslexicFont&&state.readingRuler)matches.push('neuro');
 if(state.reducedMotion&&state.largeCursor&&(state.fontSize==='lg'||state.fontSize==='xl'))matches.push('motor');
 return matches;
}
export function isStandardProfile(state:ProfileState):boolean{
 return state.fontSize==='md'&&!state.highContrast&&!state.dyslexicFont&&!state.readingRuler&&!state.largeCursor&&!state.audioGuide&&!state.reducedMotion&&!state.visualAlerts;
}
export function combinedProfilePatch(id:Exclude<DisabilityProfileId,'standard'>,state:ProfileState):Partial<ProfileState>&{readingFont?:ReadingFont}{
 const active=matchingProfiles(state),has=(name:Exclude<DisabilityProfileId,'standard'>)=>active.includes(name);
 const enlarged=state.fontSize==='xl'?'xl':'lg';
 if(!has(id)){
  switch(id){
   case 'vision':return {highContrast:true,fontSize:'xl',largeCursor:true,audioGuide:true};
   case 'hearing':return {visualAlerts:true};
   case 'neuro':return {dyslexicFont:true,readingFont:'lexend',readingRuler:true,reducedMotion:true,fontSize:enlarged};
   case 'motor':return {largeCursor:true,reducedMotion:true,fontSize:enlarged};
  }
 }
 switch(id){
  case 'vision':return {highContrast:false,audioGuide:false,largeCursor:has('motor'),fontSize:has('motor')||has('neuro')?'lg':'md'};
  case 'hearing':return {visualAlerts:false};
  case 'neuro':return {dyslexicFont:false,readingRuler:false,readingFont:'default',reducedMotion:has('motor'),fontSize:has('vision')?'xl':has('motor')?'lg':'md'};
  case 'motor':return {largeCursor:has('vision'),reducedMotion:has('neuro'),fontSize:has('vision')?'xl':has('neuro')?'lg':'md'};
 }
}
