import { describe,expect,it,vi } from 'vitest'
import { escapeForumUploadAlt, parseForumUploadImage } from '@/lib/forum-upload-image'

const path='00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000002.png'
const root='https://synthetic.invalid/storage/v1/object/public/uploads/'
const src=root+path
const canonical=(object:string)=>root+object
describe('canonical forum upload rendering',()=>{
 it('preserves supplied accessible image description and verifies exact object path',()=>{
  const get=vi.fn(canonical)
  expect(parseForumUploadImage('![Sentetik görsel açıklaması]('+src+')',get)).toEqual({src,alt:'Sentetik görsel açıklaması'})
  expect(get).toHaveBeenCalledExactlyOnceWith(path)
 })
 it.each(['jpg','gif','webp'])('accepts supported upload extension %s',ext=>{
  const url=src.replace(/png$/,ext)
  expect(parseForumUploadImage('![Synthetic description]('+url+')',canonical)?.src).toBe(url)
 })
 it.each([
  ['outside project',src.replace('synthetic.invalid','other.invalid')],
  ['wrong bucket',src.replace('/uploads/','/avatars/')],
  ['query',src+'?x=1'],['fragment',src+'#x'],
  ['wrong filename',src.replace('000000000002.png','unknown.png')],
  ['wrong extension',src.replace('png','svg')],
  ['encoded path separator',src.replace('/00000000-0000-4000-8000-000000000002','%2F00000000-0000-4000-8000-000000000002')],
  ['traversal',src.replace('/uploads/','/uploads/ignored/../')],
  ['credentials',src.replace('https://','https://synthetic-user@')],
  ['insecure remote HTTP',src.replace('https:','http:')],
  ['relative URL','/storage/v1/object/public/uploads/'+path],
 ])('rejects %s',(_name,url)=>expect(parseForumUploadImage('![Synthetic alt]('+url+')',canonical)).toBeNull())
 it('rejects empty/unstructured alt, non-image text, extra content and missing SDK configuration',()=>{
  expect(parseForumUploadImage('![]('+src+')',canonical)).toBeNull()
  expect(parseForumUploadImage('![   ]('+src+')',canonical)).toBeNull()
  expect(parseForumUploadImage('Image: ![alt]('+src+')',canonical)).toBeNull()
  expect(parseForumUploadImage('![alt]('+src+') trailing',canonical)).toBeNull()
  expect(parseForumUploadImage('![alt]('+src+')',()=>undefined)).toBeNull()
  expect(parseForumUploadImage('![alt]('+src+')',()=>{throw new Error('unconfigured synthetic')})).toBeNull()
 })
 it('permits exact configured loopback SDK URL only for local development',()=>{
  const local='http://127.0.0.1:12345/storage/v1/object/public/uploads/'
  expect(parseForumUploadImage('![Synthetic alt]('+local+path+')',object=>local+object)?.src).toBe(local+path)
  expect(parseForumUploadImage('![Synthetic alt]('+local+path+')',canonical)).toBeNull()
 })
})


describe('literal accessible uploaded image description',()=>{
 it.each([
  'Chart [A] and [B]',
  'Synthetic path C:'+String.fromCharCode(92),
  'Synthetic **literal** _under_ '+String.fromCharCode(96)+'code'+String.fromCharCode(96)+' &amp; <tag>',
  String.fromCharCode(92)+'* '+String.fromCharCode(92)+'[literal]',
  'Literal ![not a nested image](https://untrusted.invalid)',
  'Sentetik 👩‍⚕️ é açıklama',
 ])('round trips plain description through generated Markdown',alt=>{
  const encoded=escapeForumUploadAlt(alt)
  expect(parseForumUploadImage('!['+encoded+']('+src+')',canonical)).toEqual({src,alt})
 })
 it('preserves existing plain and malformed trailing slash legacy upload rendering',()=>{
  const original='Legacy path C:'+String.fromCharCode(92)
  expect(parseForumUploadImage('!['+original+']('+src+')',canonical)).toEqual({src,alt:original})
  expect(parseForumUploadImage('![Legacy &amp; plain]('+src+')',canonical)).toEqual({src,alt:'Legacy &amp; plain'})
 })
 it('still rejects unverified URLs even when a literal alt contains escaped brackets',()=>{
  const encoded=escapeForumUploadAlt('Synthetic [alt] '+String.fromCharCode(92))
  expect(parseForumUploadImage('!['+encoded+']('+src.replace('synthetic.invalid','other.invalid')+')',canonical)).toBeNull()
  expect(parseForumUploadImage('!['+encoded+']('+src+'?tracking=1)',canonical)).toBeNull()
  expect(parseForumUploadImage('!['+encoded+']('+src.replace('/uploads/','/avatars/')+')',canonical)).toBeNull()
 })
})
