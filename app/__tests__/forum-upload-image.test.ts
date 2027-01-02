import { describe,expect,it,vi } from 'vitest'
import { parseForumUploadImage } from '@/lib/forum-upload-image'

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
