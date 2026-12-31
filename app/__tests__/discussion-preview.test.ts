import {describe,it,expect} from 'vitest';
import {discussionPlainText,localDiscussionExcerpt,discussionAudioBlob} from '@/lib/discussion-preview';
describe('discussion preview',()=>{
 it('removes encoded audio and formatting before text provider calls',()=>{expect(discussionPlainText('**Hello** [AUDIO]data:audio/webm;base64,YQ==[/AUDIO] [QUOTE="name"]World[/QUOTE]')).toBe('Hello World')});
 it('takes a bounded local excerpt',()=>{expect(localDiscussionExcerpt('One. Two. Three. Four.')).toBe('One. Two. Three.');expect(localDiscussionExcerpt('x'.repeat(1000))).toHaveLength(900)});
 it('validates recorded audio without returning data URLs',()=>{const blob=discussionAudioBlob('data:audio/webm;codecs=opus;base64,YQ==');expect(blob.type).toBe('audio/webm');expect(blob.size).toBe(1);expect(()=>discussionAudioBlob('data:text/html;base64,YQ==')).toThrow();expect(()=>discussionAudioBlob('not valid')).toThrow()});
});
