import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import sharp from 'sharp';
import { sameOrigin, isOwnerUser, getApplicationRole, hasDeploymentRoleAssignment } from './auth.mjs';
process.env.SESSION_SECRET ||= 'test-session-secret-for-public-order-tracking-only';

// Owner content writes require an owner identity; public catalog and coupon quotes remain public.
// Customer one-time coupon claims and reference redemption use test identities.
mock.module('./auth.mjs', { namedExports: {
  sameOrigin, isOwnerUser, getApplicationRole, hasDeploymentRoleAssignment,
  isSuperAdminUser: user => user.id === 'test-superadmin' || user.publicMetadata?.role === 'super_admin',
  authConfigured: () => false,
  optionalUserId: req => req.get('x-test-user') || undefined,
  authenticated: (req,res,next) => { const id=req.get('x-test-user'); if (!id) return res.status(401).json({error:'Sign in'}); req.userId=id; next(); },
  ownerOnly: (req,res,next) => req.userId==='test-owner' ? next() : res.status(403).json({error:'Not owner'}),
  superAdminOnly: (req,res,next) => req.userId==='test-superadmin' ? (req.platformAdminId=req.userId,next()) : res.status(403).json({error:'Not super admin'}),
}});
const { createApp, db } = await import('./app.mjs');

test('persistent products, safe media, public scheduled slides and atomic coupon claims', async () => {
  const schema = `montys_check_${randomUUID().replaceAll('-','')}`;
  assert.match(schema,/^montys_check_[a-f0-9]+$/);
  const admin = new Pool({connectionString:process.env.DATABASE_URL,max:1});
  const pool = new Pool({connectionString:process.env.DATABASE_URL,options:`-c search_path=${schema},public`,max:8});
  let server;
  try {
    await admin.query(`CREATE SCHEMA "${schema}"`);
    await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
    const identityStore=new Map([
      ['user_role_target',{id:'user_role_target',firstName:'Test',lastName:'Operator',emailAddresses:[{id:'email_primary',emailAddress:'operator@example.test'}],primaryEmailAddressId:'email_primary',publicMetadata:{role:'customer'},createdAt:0,lastSignInAt:null}],
      ['user_superadmin',{id:'user_superadmin',firstName:'Test',lastName:'Administrator',emailAddresses:[],publicMetadata:{role:'super_admin'},createdAt:0,lastSignInAt:null}],
      ['test-manager',{id:'test-manager',publicMetadata:{role:'manager'}}],
      ['test-kitchen',{id:'test-kitchen',publicMetadata:{role:'kitchen'}}],
      ['test-customer',{id:'test-customer',publicMetadata:{role:'customer'}}],
      ['test-owner',{id:'test-owner',publicMetadata:{role:'owner'}}],
    ]);
    const identityClient={users:{
      getUser:async id=>{const user=identityStore.get(id);if(!user)throw Object.assign(new Error('Not found'),{status:404});return structuredClone(user);},
      getUserList:async({limit,offset})=>({data:[...identityStore.values()].slice(offset,offset+limit).map(user=>structuredClone(user))}),
      updateUserMetadata:async(id,{publicMetadata})=>{const user=identityStore.get(id);user.publicMetadata={...user.publicMetadata,...publicMetadata};return structuredClone(user);},
    }};
    const app=createApp(pool,identityClient); server=app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
    const base=`http://127.0.0.1:${server.address().port}`;
    const request=async(path,body,identity='test-owner',method='POST')=>{
      const response=await fetch(base+path,{method,headers:{origin:base,'content-type':'application/json',...(identity?{'x-test-user':identity}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
      return {status:response.status,data:await response.json()};
    };
    const publicConfig = await request('/api/platform/public-config',undefined,null,'GET');
    assert.equal(publicConfig.status,200);
    assert.equal(publicConfig.data.version,0);
    assert.equal((await request('/api/platform-admin/config',undefined,'test-owner','GET')).status,403);
    let adminRecord = await request('/api/platform-admin/config',undefined,'test-superadmin','GET');
    assert.equal(adminRecord.status,200);
    const listedUsers=await request('/api/platform-admin/users?limit=10',undefined,'test-superadmin','GET');
    assert.equal(listedUsers.status,200);
    assert.equal(listedUsers.data.users.find(user=>user.id==='user_role_target').role,'customer');
    assert.equal((await request('/api/platform-admin/users/user_role_target/role',{role:'super_admin'},'test-superadmin','PUT')).status,400);
    assert.equal((await request('/api/platform-admin/users/user_superadmin/role',{role:'owner',expectedRole:'customer'},'test-superadmin','PUT')).status,409);
    const assignedRole=await request('/api/platform-admin/users/user_role_target/role',{role:'owner',expectedRole:'customer'},'test-superadmin','PUT');
    assert.equal(assignedRole.status,200);
    assert.equal((await request('/api/auth/me',undefined,'user_role_target','GET')).data.role,'owner');
    const roleAudit=await request('/api/platform-admin/role-audit',undefined,'test-superadmin','GET');
    assert.equal(roleAudit.data.entries.length,1);
    assert.equal(roleAudit.data.entries[0].status,'completed');
    const invalidFeatureDraft = structuredClone(adminRecord.data.config);
    invalidFeatureDraft.features['storefront.menu']=false;
    assert.equal((await request('/api/platform-admin/config/preview',{config:invalidFeatureDraft},'test-superadmin')).status,400);
    assert.equal((await request('/api/platform-admin/config',undefined,null,'GET')).status,401);
    assert.equal((await request('/api/platform-admin/config',{config:adminRecord.data.config,expectedVersion:0},'test-owner','PUT')).status,403);
    const operationsModuleOff = structuredClone(adminRecord.data.config);
    operationsModuleOff.modules.operations = false;
    assert.equal((await request('/api/platform-admin/config/preview',{config:operationsModuleOff},'test-superadmin')).status,400);
    assert.equal((await request('/api/platform-admin/config',{config:operationsModuleOff,expectedVersion:0},'test-superadmin','PUT')).status,400);
    const kitchenFeatureOff = structuredClone(adminRecord.data.config);
    kitchenFeatureOff.features['operations.kitchen_display'] = false;
    assert.equal((await request('/api/platform-admin/config/preview',{config:kitchenFeatureOff},'test-superadmin')).status,400);
    const managerFeatureOff = structuredClone(adminRecord.data.config);
    managerFeatureOff.features['operations.manager_desk'] = false;
    assert.equal((await request('/api/platform-admin/config/preview',{config:managerFeatureOff},'test-superadmin')).status,400);
    const missingWhatsAppDestination = structuredClone(adminRecord.data.config);
    missingWhatsAppDestination.features['storefront.whatsapp_handoff']=true;
    missingWhatsAppDestination.restaurant.contact.whatsapp=undefined;
    assert.equal((await request('/api/platform-admin/config/preview',{config:missingWhatsAppDestination},'test-superadmin')).status,400);
    const featureDraft = structuredClone(adminRecord.data.config);
    featureDraft.features['storefront.gallery']=false;
    const preview = await request('/api/platform-admin/config/preview',{config:featureDraft},'test-superadmin');
    assert.equal(preview.status,200);
    assert.equal(preview.data.valid,true);
    assert.equal((await request('/api/platform/public-config',undefined,null,'GET')).data.features['storefront.gallery'],true);
    const savedSettings = await request('/api/platform-admin/config',{config:featureDraft,expectedVersion:0},'test-superadmin','PUT');
    assert.equal(savedSettings.status,200);
    assert.equal(savedSettings.data.version,1);
    assert.equal((await request('/api/platform/public-config',undefined,null,'GET')).data.features['storefront.gallery'],false);
    let audit = await request('/api/platform-admin/audit',undefined,'test-superadmin','GET');
    assert.equal(audit.data.entries.length,1);
    assert.equal(audit.data.entries[0].change_key,'storefront.gallery');
    const restored = await request('/api/platform-admin/config/rollback',{auditId:audit.data.entries[0].id,expectedVersion:1},'test-superadmin');
    assert.equal(restored.status,200);
    assert.equal(restored.data.version,2);
    assert.equal((await request('/api/platform/public-config',undefined,null,'GET')).data.features['storefront.gallery'],true);
    audit = await request('/api/platform-admin/audit',undefined,'test-superadmin','GET');
    assert.equal(audit.data.entries.length,2);
    assert.equal((await request('/api/owner/content',undefined,'test-owner','GET')).status,200);
    const bytes=await sharp({create:{width:60,height:60,channels:3,background:'#5c1a2e'}}).png().toBuffer();
    const form=new FormData(); form.set('file',new Blob([bytes],{type:'image/png'}),'menu.png');
    const uploaded=await fetch(`${base}/api/owner/media`,{method:'POST',headers:{origin:base,'x-test-user':'test-owner'},body:form});
    assert.equal(uploaded.status,201); const media=await uploaded.json();
    assert.equal(media.type,'image');
    const image=await fetch(base+media.url); assert.equal(image.headers.get('content-type'),'image/webp'); assert.ok((await image.arrayBuffer()).byteLength>0);
    const partial=await fetch(base+media.url,{headers:{range:'bytes=0-9'}}); assert.equal(partial.status,206); assert.equal((await partial.arrayBuffer()).byteLength,10);
    const bad=new FormData(); bad.set('file',new Blob(['<svg onload="alert(1)"/>'],{type:'image/svg+xml'}),'unsafe.svg');
    assert.equal((await fetch(`${base}/api/owner/media`,{method:'POST',headers:{origin:base,'x-test-user':'test-owner'},body:bad})).status,400);
    const product={name:'Fresh menu burger',slug:'fresh-menu-burger',category:'cat-burgers',description:'A real test product',price:250,mediaId:media.id,available:true,featured:true,bestSeller:true,dietary:['veg']};
    let saved=await request('/api/owner/products',product,'test-owner'); assert.equal(saved.status,201); const productId=saved.data.id;
    assert.equal((await fetch(base+'/restaurant-api/catalog')).status,200);
    const catalog=async()=>{const r=await fetch(base+'/api/catalog'); assert.equal(r.status,200); return r.json();};
    assert.ok((await catalog()).products.some(p=>p.id===productId));
    assert.equal((await request('/api/owner/products',product)).status,409);
    saved=await request('/api/owner/products',{...product,id:productId,price:280,mediaId:undefined},'test-owner'); assert.equal(saved.status,201);
    assert.equal((await catalog()).products.find(p=>p.id===productId).price,280);
    assert.equal((await request(`/api/owner/products/${productId}`,{archived:true},'test-owner','PATCH')).status,200);
    assert.ok(!(await catalog()).products.some(p=>p.id===productId));
    await request(`/api/owner/products/${productId}`,{archived:false},'test-owner','PATCH');
    const slide={kind:'offer',title:'A test offer',description:'Owner supplied',mediaId:media.id,link:'/menu',active:true,sortOrder:2,startsAt:null,endsAt:null};
    const live=await request('/api/owner/slides',slide); assert.equal(live.status,201);
    assert.equal((await request('/api/owner/slides',{...slide,kind:'highlight',title:'Future',startsAt:'2099-01-01T00:00:00Z'})).status,201);
    assert.equal((await catalog()).slides.length,1);
    await request(`/api/owner/slides/${live.data.id}`,{active:false},'test-owner','PATCH'); assert.equal((await catalog()).slides.length,0);
    await request(`/api/owner/slides/${live.data.id}`,undefined,'test-owner','DELETE');
    const coupon={code:'RACE20',discountType:'percent',amount:20,minimumSpend:0,maxDiscount:null,startsAt:null,endsAt:'2099-02-01T00:00:00Z',maxUses:1,perCustomerLimit:1,active:true};
    const savedCoupon=await request('/api/owner/coupons',coupon); assert.equal(savedCoupon.status,201);
    assert.equal((await request('/api/owner/coupons',coupon)).status,409);
    const cart=[{menuItemId:productId,quantity:1}];
    const quoted=await request('/api/coupons/quote',{code:'RACE20',items:cart},null); assert.equal(quoted.data.total,224);
    const reqId=randomUUID();
    const requests=await Promise.all([
      request('/api/coupons/claim',{code:'RACE20',items:cart,requestId:reqId},'customer-one'),
      request('/api/coupons/claim',{code:'RACE20',items:cart,requestId:randomUUID()},'customer-two'),
    ]);
    assert.equal(requests.filter(r=>r.status===201).length,1);
    const winningReceipt = requests.find(r=>r.status===201).data;
    assert.equal((await request(`/api/coupons/claims/${winningReceipt.id}`,undefined,'customer-one','GET')).status,403);
    const verified = await request(`/api/coupons/claims/${winningReceipt.id}`,undefined,'test-owner','GET');
    assert.equal(verified.data.validAtLookup,true); assert.equal(verified.data.redeemedAt,null);
    assert.equal((await request(`/api/owner/claims/${winningReceipt.id}/redeem`,{},null)).status,401);
    const redemptions = await Promise.all([
      request(`/api/owner/claims/${winningReceipt.id}/redeem`,{}),
      request(`/api/owner/claims/${winningReceipt.id}/redeem`,{}),
    ]);
    assert.equal(redemptions.filter(r=>r.status===200).length,1);
    assert.equal(redemptions.filter(r=>r.status===409).length,1);
    const winner=requests[0].status===201 ? 'customer-one' : 'customer-two';
    if (winner==='customer-one') {
      const retry=await request('/api/coupons/claim',{code:'RACE20',items:cart,requestId:reqId},winner);
      assert.equal(retry.status,200); assert.equal(retry.data.id,requests[0].data.id);
      const changed=await request('/api/coupons/claim',{code:'RACE20',items:[{menuItemId:productId,quantity:2}],requestId:reqId},winner); assert.equal(changed.status,400);
    }
    const content=await request('/api/owner/content',undefined,'test-owner','GET');
    assert.equal(content.data.coupons[0].used,1);
    assert.equal((await request('/api/coupons/quote',{code:'RACE20',items:cart},'customer-three')).status,400);
    const perUser=await request('/api/owner/coupons',{...coupon,code:'ONCE',maxUses:10});
    assert.equal(perUser.status,201);
    assert.equal((await request('/api/coupons/claim',{code:'ONCE',items:cart,requestId:randomUUID()},'customer-one')).status,201);
    assert.equal((await request('/api/coupons/quote',{code:'ONCE',items:cart},'customer-one')).status,400);
    assert.equal((await request('/api/coupons/quote',{code:'ONCE',items:cart},null)).status,200);
    assert.equal((await request('/api/coupons/claim',{code:'ONCE',items:cart,requestId:randomUUID()},'customer-one')).status,400);
    assert.equal((await request('/api/owner/coupons',{...coupon,code:'BAD',amount:110})).status,400);
    assert.equal((await request('/api/owner/coupons',{...coupon,code:'EXPIRED',endsAt:'2020-01-01T00:00:00Z'})).status,400);

    assert.equal((await request('/api/staff/orders',undefined,null,'GET')).status,401);
    assert.equal((await request('/api/staff/orders',undefined,'test-customer','GET')).status,403);
    assert.equal((await request('/api/staff/orders',undefined,'test-owner','GET')).status,403);
    assert.deepEqual((await request('/api/staff/orders',undefined,'test-manager','GET')).data.orders,[]);
    const checkoutRequestId = randomUUID();
    const publicOrderInput = {
      requestId: checkoutRequestId, customerName: 'Website guest', orderType: 'pickup',
      items: [{ menuItemId: 'MENU_ITEM_001', quantity: 2 }],
    };
    const websiteOrderResponse = await request('/api/public/orders', publicOrderInput, null);
    assert.equal(websiteOrderResponse.status,201);
    const websiteOrder = websiteOrderResponse.data.order;
    assert.equal(websiteOrder.source,'website');
    assert.equal(websiteOrder.status,'PLACED');
    assert.equal(websiteOrder.paymentStatus,'NOT_COLLECTED');
    assert.equal(websiteOrder.items[0].quantity,2);
    assert.equal(websiteOrder.total,websiteOrder.items[0].unitPrice * 2);
    assert.match(websiteOrderResponse.data.accessToken,/^[0-9a-f]{64}$/);
    const websiteReplay = await request('/api/public/orders',publicOrderInput,null);
    assert.equal(websiteReplay.status,200);
    assert.equal(websiteReplay.data.order.id,websiteOrder.id);
    assert.equal(websiteReplay.data.accessToken,websiteOrderResponse.data.accessToken);
    assert.equal((await request('/api/public/orders',{...publicOrderInput,items:[{menuItemId:'MENU_ITEM_001',quantity:1}]},null)).status,409);
    assert.equal((await request('/api/public/orders',{...publicOrderInput,requestId:randomUUID(),items:[{menuItemId:'forged',quantity:2}]},null)).status,400);
    const orderAccessHeaders = token => ({'x-order-access-token':token});
    assert.equal((await fetch(base+`/api/public/orders/${websiteOrder.id}`,{headers:{origin:base}})).status,404);
    assert.equal((await fetch(base+`/api/public/orders/${websiteOrder.id}`,{headers:{origin:base,...orderAccessHeaders('0'.repeat(64))}})).status,404);
    const publicTracking = await fetch(base+`/api/public/orders/${websiteOrder.id}`,{headers:{origin:base,...orderAccessHeaders(websiteOrderResponse.data.accessToken)}});
    assert.equal(publicTracking.status,200);
    assert.equal((await publicTracking.json()).order.id,websiteOrder.id);
    assert.equal((await request('/api/staff/orders',undefined,'test-manager','GET')).data.orders.some(order=>order.id===websiteOrder.id),true);
    assert.equal((await request('/api/owner/live-orders',undefined,'test-customer','GET')).status,403);
    assert.equal((await request(`/api/kitchen/orders/${websiteOrder.id}/status`,{status:'PREPARING',expectedRevision:0},'test-kitchen','PATCH')).status,409);
    const websiteAccepted = await request(`/api/manager/orders/${websiteOrder.id}/status`,{status:'ACCEPTED',expectedRevision:0},'test-manager','PATCH');
    assert.equal(websiteAccepted.status,200);
    const acceptedTracking = await fetch(base+`/api/public/orders/${websiteOrder.id}`,{headers:{origin:base,...orderAccessHeaders(websiteOrderResponse.data.accessToken)}});
    assert.equal((await acceptedTracking.json()).order.status,'ACCEPTED');
    const websitePreparing = await request(`/api/kitchen/orders/${websiteOrder.id}/status`,{status:'PREPARING',expectedRevision:1},'test-kitchen','PATCH');
    assert.equal(websitePreparing.status,200);
    const websiteReady = await request(`/api/kitchen/orders/${websiteOrder.id}/status`,{status:'READY',expectedRevision:2},'test-kitchen','PATCH');
    assert.equal(websiteReady.status,200);
    const websiteCompleted = await request(`/api/manager/orders/${websiteOrder.id}/status`,{status:'COMPLETED',expectedRevision:3},'test-manager','PATCH');
    assert.equal(websiteCompleted.status,200);
    const ownerReport = await request('/api/owner/live-orders',undefined,'test-owner','GET');
    assert.equal(ownerReport.status,200);
    assert.equal(ownerReport.data.orders.some(order=>order.id===websiteOrder.id),true);
    assert.equal(ownerReport.data.completedCount,1);
    assert.equal(ownerReport.data.completedOrderValue,websiteOrder.total);
    const concurrentCheckoutInput={...publicOrderInput,requestId:randomUUID()};
    const duplicateCheckoutAttempts=await Promise.all([
      request('/api/public/orders',concurrentCheckoutInput,null),
      request('/api/public/orders',concurrentCheckoutInput,null),
    ]);
    assert.equal(duplicateCheckoutAttempts.filter(result=>result.status===201).length,1);
    assert.equal(duplicateCheckoutAttempts.filter(result=>result.status===200).length,1);
    assert.equal(duplicateCheckoutAttempts[0].data.order.id,duplicateCheckoutAttempts[1].data.order.id);
    assert.equal((await request('/api/manager/orders',{
      source:'counter',orderType:'pickup',items:[{menuItemId:'MENU_ITEM_001',quantity:2}],
    },'test-kitchen')).status,403);
    const createdLiveOrder=await request('/api/manager/orders',{
      source:'counter',orderType:'pickup',customerName:'Test guest',items:[{menuItemId:'MENU_ITEM_001',quantity:2}],
    },'test-manager');
    assert.equal(createdLiveOrder.status,201);
    const liveOrder=createdLiveOrder.data.order;
    assert.equal(liveOrder.dataStatus,'PRODUCTION');
    assert.equal(liveOrder.verificationStatus,'LIVE_STAFF');
    assert.equal(liveOrder.revision,0);
    assert.equal((await request('/api/kitchen/orders/'+liveOrder.id+'/status',{
      status:'PREPARING',expectedRevision:0,
    },'test-manager','PATCH')).status,403);
    assert.equal((await request('/api/manager/orders/'+liveOrder.id+'/status',{
      status:'ACCEPTED',expectedRevision:0,
    },'test-kitchen','PATCH')).status,403);

    const acceptedLiveOrder=await request('/api/manager/orders/'+liveOrder.id+'/status',{
      status:'ACCEPTED',expectedRevision:0,
    },'test-manager','PATCH');
    assert.equal(acceptedLiveOrder.status,200);
    assert.equal(acceptedLiveOrder.data.order.status,'ACCEPTED');
    assert.equal(acceptedLiveOrder.data.order.revision,1);
    const kitchenReload=await request('/api/staff/orders',undefined,'test-kitchen','GET');
    assert.deepEqual(kitchenReload.data.orders.find(order=>order.id===liveOrder.id),acceptedLiveOrder.data.order);

    const preparingLiveOrder=await request('/api/kitchen/orders/'+liveOrder.id+'/status',{
      status:'PREPARING',expectedRevision:1,
    },'test-kitchen','PATCH');
    assert.equal(preparingLiveOrder.status,200);
    assert.equal(preparingLiveOrder.data.order.preparationStartedAt !== undefined,true);
    const readyLiveOrder=await request('/api/kitchen/orders/'+liveOrder.id+'/status',{
      status:'READY',expectedRevision:2,
    },'test-kitchen','PATCH');
    assert.equal(readyLiveOrder.status,200);
    assert.equal(readyLiveOrder.data.order.status,'READY');
    const completedLiveOrder=await request('/api/manager/orders/'+liveOrder.id+'/status',{
      status:'COMPLETED',expectedRevision:3,
    },'test-manager','PATCH');
    assert.equal(completedLiveOrder.status,200);
    assert.equal(completedLiveOrder.data.order.status,'COMPLETED');
    const managerReload=await request('/api/staff/orders',undefined,'test-manager','GET');
    const kitchenFinalReload=await request('/api/staff/orders',undefined,'test-kitchen','GET');
    assert.deepEqual(managerReload.data.orders.find(order=>order.id===liveOrder.id),completedLiveOrder.data.order);
    assert.deepEqual(kitchenFinalReload.data.orders.find(order=>order.id===liveOrder.id),completedLiveOrder.data.order);

    const concurrentOrder=await request('/api/manager/orders',{
      source:'whatsapp',orderType:'pickup',items:[{menuItemId:'MENU_ITEM_002',quantity:1}],
    },'test-manager');
    assert.equal(concurrentOrder.status,201);
    const concurrentId=concurrentOrder.data.order.id;
    const conflictingUpdates=await Promise.all([
      request('/api/manager/orders/'+concurrentId+'/status',{status:'ACCEPTED',expectedRevision:0},'test-manager','PATCH'),
      request('/api/manager/orders/'+concurrentId+'/status',{status:'CANCELLED',expectedRevision:0},'test-manager','PATCH'),
    ]);
    assert.equal(conflictingUpdates.filter(result=>result.status===200).length,1);
    assert.equal(conflictingUpdates.filter(result=>result.status===409).length,1);
    const concurrencyReload=await request('/api/staff/orders',undefined,'test-kitchen','GET');
    const finalConcurrentOrder=concurrencyReload.data.orders.find(order=>order.id===concurrentId);
    assert.equal(finalConcurrentOrder.revision,1);
    assert.ok(['ACCEPTED','CANCELLED'].includes(finalConcurrentOrder.status));

    const disabledMenuConfig = structuredClone(restored.data.config);
    for (const key of ['storefront.menu','storefront.product_details','storefront.cart','storefront.checkout','storefront.coupons','storefront.coupon_verification','storefront.whatsapp_handoff']) disabledMenuConfig.features[key]=false;
    const disabledMenu = await request('/api/platform-admin/config',{config:disabledMenuConfig,expectedVersion:2},'test-superadmin','PUT');
    assert.equal(disabledMenu.status,200);
    assert.equal((await fetch(base+'/api/catalog')).status,404);
  } finally {
    if(server) await new Promise(resolve=>server.close(resolve));
    await pool.end();
    await admin.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await admin.end(); await db.end();
  }
});
