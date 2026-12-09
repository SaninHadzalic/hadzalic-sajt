'use strict';
// Requires jsdom in NODE_PATH (test-only dependency; never shipped in dist).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(m => !/src=|application\/ld\+json/.test(m[1])).map(m => m[2]);
for (const file of fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
  new vm.Script(fs.readFileSync(path.join(root, 'js', file), 'utf8'), {filename:file});
}
function setup() {
  const dom = new JSDOM(html, {url:'https://hadzalic.co/', runScripts:'outside-only'});
  const w = dom.window;
  w.setTimeout = () => 0; w.setInterval = () => 0;
  // Avoid automatic application startup; each behavior is invoked deliberately below.
  const addListener = w.document.addEventListener.bind(w.document);
  w.document.addEventListener = (type, fn, opts) => {
    if (type !== 'DOMContentLoaded') addListener(type, fn, opts);
  };
  const addWindowListener = w.addEventListener.bind(w);
  w.addEventListener = (type, fn, opts) => { if (type !== 'load') addWindowListener(type, fn, opts); };
  w.alert = () => {}; w.confirm = () => true; w._t = key => key;
  w.eval(fs.readFileSync(path.join(root,'js/safe-content.js'),'utf8'));
  w.eval(fs.readFileSync(path.join(root,'js/supabase.js'),'utf8'));
  return dom;
}
function evaluate(w, marker) {
  const script = scripts.find(s => s.includes(marker));
  assert.ok(script, marker); w.eval(script);
}
(async () => {
  const dom = setup(), w = dom.window, d = w.document;
  const attack = '<img src=x onerror="alert(1)">';
  const clean = w.hcSanitizeHTML('<p>Hello <strong>world</strong></p><svg onload="alert(1)"></svg><a href="javascript:alert(1)">link</a><img src="https://res.cloudinary.com/demo/a.jpg" onerror="alert(1)"><iframe srcdoc="x"></iframe>');
  const result = d.createElement('div'); result.innerHTML = clean;
  assert.equal(result.querySelector('strong').textContent, 'world');
  assert.equal(result.querySelectorAll('svg,iframe,script,[onerror],[onload],a[href]').length,0);
  assert.equal(result.querySelector('img').src,'https://res.cloudinary.com/demo/a.jpg');
  assert.equal(w.hcSafeUrl('javascript:alert(1)',false),'');
  assert.equal(w.hcSafeUrl('https://evil.example/image.jpg',true),'');
  assert.equal(w.hcSafeUrl('',true),'');

  evaluate(w,'function renderUsers(');
  const id = 'test-"-id';
  w.renderUsers([{id,full_name:attack,email:attack,phone:attack,role:'novi'}]);
  assert.equal(d.querySelector('#adminUserList img'),null);
  assert.equal(d.querySelector('.user-name').textContent,attack);
  const save = d.querySelector('[data-hc-action="saveUserRole"]');
  assert.equal(save.dataset.id,id);
  assert.equal(save.getAttribute('onclick'),null);
  let clicked;
  w.saveUserRole = async value => { clicked = value; };
  save.click(); await Promise.resolve();
  assert.equal(clicked,id);

  let user = null;
  const rejected = {error:{message:'Denied by RLS'}};
  const query = {upsert(){return this;},select(){return this;},single:async()=>rejected};
  w._supa = {auth:{getUser:async()=>({data:{user}})},from:()=>query};
  w.sessionStorage.setItem('adminAuth','1');
  assert.equal(await w.hcIsAdmin(),false);
  user = {user_metadata:{role:'admin'},app_metadata:{}};
  assert.equal(await w.hcIsAdmin(),false);
  user.app_metadata.role = 'admin';
  assert.equal(await w.hcIsAdmin(),true);
  await assert.rejects(w.saveSettingsToCloud({}), error => error.message === 'Denied by RLS');
  w._supa.auth.getUser = async()=>{throw new Error('Network down');};
  assert.equal(await w.hcIsAdmin(),false);

  evaluate(w,'async function loadAdminReviews(');
  w.hcRequireAdmin = async()=>true;
  const row = {id:'review-1',full_name:attack,content:attack,stars:5,status:'pending'};
  w._supa = {from:()=>({select(){return this;},eq(){return this;},order:async()=>({data:[row]})})};
  await w.loadAdminReviews();
  assert.equal(d.querySelector('#adminReviewsList img'),null);
  assert.equal(d.querySelector('[data-hc-action="moderateReview"]').dataset.status,'approved');
  let refreshed = false, message = '';
  w.loadAdminReviews = ()=>{refreshed=true;}; w.alert = value=>{message=value;};
  w._supa = {from:()=>({update:()=>({eq:()=>({select:()=>({single:async()=>rejected})})})})};
  await w.moderateReview('review-1','approved');
  assert.equal(refreshed,false); assert.match(message,/Denied by RLS/);

  // Settings failures must not replace the last successfully saved local copy.
  w.eval(html.slice(html.indexOf('async function adminSave()'),html.indexOf('async function adminApply()')));
  w.localStorage.setItem('adminSettings','{"bannerText":"previous"}');
  w.loadCustomDB = ()=>[];
  w.saveSettingsToCloud = async()=>{throw new Error('Offline');};
  await assert.rejects(w.adminSave(),/Offline/);
  assert.equal(w.localStorage.getItem('adminSettings'),'{"bannerText":"previous"}');

  evaluate(w,'async function saveBlogPost(');
  w._supa = {from:()=>({select(){return this;},order:async()=>({data:[{id:'post-1',title:attack,tag:'novosti',status:'draft'}]})})};
  await w.loadBlogAdminList();
  assert.equal(d.querySelector('#blogAdminList img'),null);
  assert.equal(d.querySelector('[data-hc-action="editBlogPost"]').dataset.id,'post-1');
  assert.equal(d.querySelector('[data-hc-action="deleteBlogPost"]').dataset.id,'post-1');

  evaluate(w,'function enableAnalytics(');
  assert.equal(d.querySelector('script[src*="googletagmanager"]'),null);
  w.localStorage.setItem('cookieConsent','rejected');w.enableAnalytics();
  assert.equal(d.querySelector('script[src*="googletagmanager"]'),null);
  w.localStorage.setItem('cookieConsent','accepted');w.enableAnalytics();w.enableAnalytics();
  assert.equal(d.querySelectorAll('script[src*="googletagmanager"]').length,1);
  assert.match(d.querySelector('meta[http-equiv="Content-Security-Policy"]').content,/connect-src[^;]*https:\/\/api.cloudinary.com/);
  assert.equal(d.querySelector('script[src="js/push.js"]'),null);
  assert.ok(fs.existsSync(path.join(root,'dist/privatnost.html')));
  assert.equal(fs.existsSync(path.join(root,'dist/scripts/supabase-admin-hardening.sql')),false);
  dom.window.close();
  console.log('PASS: XSS payloads, safe rich text, admin auth bypass denial, dynamic buttons, rejected writes, consent and public build isolation.');
})().catch(error=>{console.error(error);process.exitCode=1;});
