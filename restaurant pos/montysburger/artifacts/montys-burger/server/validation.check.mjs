import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuote, couponSchema, productSchema, slideSchema, isScheduledActive } from './validation.mjs';
import { isOwnerUser, isSuperAdminUser, authConfigured } from './auth.mjs';
import { createApp, db } from './app.mjs';

const now = Date.parse('2030-01-01T00:00:00Z');
const coupon = { code:'SAVE10', active:true, startsAt:null, endsAt:'2030-02-01T00:00:00Z', discountType:'percent', amount:10, minimumSpend:0, maxDiscount:null, used:0, maxUses:5, perCustomerLimit:1 };
const products = [{ id:'p1', name:'Burger', price:199.99, available:true }];
test('server prices and integer currency determine discounts, never client totals', () => {
  const quote = calculateQuote(coupon, products, [{menuItemId:'p1',quantity:2,unitPrice:1}], 0, now);
  assert.equal(quote.subtotal,399.98); assert.equal(quote.discount,39.99); assert.equal(quote.total,359.99);
});
test('discount never exceeds subtotal or owner maximum', () => {
  assert.equal(calculateQuote({...coupon,amount:90,maxDiscount:20},products,[{menuItemId:'p1',quantity:1}],0,now).discount,20);
  assert.equal(calculateQuote({...coupon,discountType:'fixed',amount:1000},products,[{menuItemId:'p1',quantity:1}],0,now).total,0);
});
test('inactive, expired, not-yet-started and exhausted coupons are rejected', () => {
  for (const patch of [{active:false},{endsAt:'2029-01-01T00:00:00Z'},{startsAt:'2031-01-01T00:00:00Z'},{used:5}])
    assert.throws(() => calculateQuote({...coupon,...patch},products,[{menuItemId:'p1',quantity:1}],0,now));
  assert.throws(() => calculateQuote(coupon,products,[{menuItemId:'p1',quantity:1}],1,now));
});
test('unavailable, duplicate, unknown and forged carts are rejected', () => {
  for (const items of [[{menuItemId:'missing',quantity:1}],[{menuItemId:'p1',quantity:-1}],[{menuItemId:'p1',quantity:1.5}],[{menuItemId:'p1',quantity:21}],[{menuItemId:'p1',quantity:1},{menuItemId:'p1',quantity:1}]])
    assert.throws(() => calculateQuote(coupon,products,items,0,now));
  assert.throws(() => calculateQuote(coupon,[{...products[0],available:false}],[{menuItemId:'p1',quantity:1}],0,now));
  assert.throws(() => calculateQuote({...coupon,minimumSpend:200},products,[{menuItemId:'p1',quantity:1}],0,now));
});
test('invalid discounts, dates, external links and unsafe product input fail validation', () => {
  assert.equal(couponSchema.safeParse({...coupon,amount:101}).success,false);
  assert.equal(couponSchema.safeParse({...coupon,startsAt:'2031-01-01T00:00:00Z'}).success,false);
  assert.equal(slideSchema.safeParse({kind:'offer',title:'An offer',description:'',link:'//evil.test'}).success,false);
  assert.equal(productSchema.safeParse({name:'Burger',slug:'bad/slug',category:'cat-burgers',description:'Hello',price:20}).success,false);
  assert.equal(productSchema.safeParse({name:'Burger',slug:'burger',category:'cat-burgers',description:'Hello',price:20.123}).success,false);
});
test('schedules use exclusive expiry and inclusive start', () => {
  assert.equal(isScheduledActive({active:true,startsAt:'2030-01-01T00:00:00Z',endsAt:'2030-01-02T00:00:00Z'},now),true);
  assert.equal(isScheduledActive({active:true,endsAt:'2030-01-01T00:00:00Z'},now),false);
});
test('first signup and client-side role claims never confer ownership', () => {
  assert.equal(isOwnerUser({id:'customer',unsafeMetadata:{role:'owner'}},''),false);
  assert.equal(isOwnerUser({id:'customer',publicMetadata:{}},''),false);
  assert.equal(isOwnerUser({id:'owner',publicMetadata:{}},'owner'),true);
  assert.equal(isOwnerUser({id:'authorized',publicMetadata:{role:'owner'}},''),true);
  assert.equal(isSuperAdminUser({id:'customer',unsafeMetadata:{role:'super_admin'}},''),false);
  assert.equal(isSuperAdminUser({id:'owner',publicMetadata:{role:'owner'}},''),false);
  assert.equal(isSuperAdminUser({id:'authorized-admin'},'authorized-admin'),true);
  assert.equal(isSuperAdminUser({id:'authorized-admin',publicMetadata:{role:'super_admin'}},''),true);
});
test('unauthenticated owner content management fails closed', async () => {
  const app = createApp({query:async () => ({rows:[]})});
  const server = app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const publicResponse = await fetch(`${base}/api/catalog`);
    assert.equal(publicResponse.status,200);
    assert.ok((await publicResponse.json()).products.length > 0);
    const managerContent = await fetch(`${base}/api/owner/content`,{headers:{origin:base}});
    assert.equal(managerContent.status,authConfigured() ? 401 : 503);
    const invalidEditorInput = await fetch(`${base}/api/owner/products`,{method:'POST',headers:{origin:base,'content-type':'application/json'},body:'{}'});
    assert.equal(invalidEditorInput.status,authConfigured() ? 401 : 503);
    const csrf = await fetch(`${base}/api/owner/products`,{method:'POST',headers:{origin:'https://evil.test','content-type':'application/json'},body:'{}'});
    assert.equal(csrf.status,403);
  } finally { await new Promise(resolve=>server.close(resolve)); await db.end(); }
});
