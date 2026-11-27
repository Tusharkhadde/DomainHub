import {query,transaction} from '../repositories/database.js';
import {fail} from '../utils/errors.js';
import {domainStatus} from '../utils/domainStatus.js';
const money=x=>Number(x).toFixed(2);
const toCents=x=>Math.round(Number(x)*100);
const payFail=()=>process.env.SIMULATE_PAYMENT_FAILURE==='true';
// Store auction times as 'YYYY-MM-DD HH:MM:SS' UTC so they compare correctly
// against SQL CURRENT_TIMESTAMP on every dialect (SQLite stores them as TEXT).
const toDbDateTime=d=>new Date(d).toISOString().slice(0,19).replace('T',' ');
// Parse DB datetimes back to Date. MySQL/SQLite return 'YYYY-MM-DD HH:MM:SS'
// which Date would read as local time; treat it as UTC. ISO strings pass through.
const parseDbDate=v=>{
  if(v==null)return new Date(NaN);
  if(v instanceof Date)return v;
  const s=String(v);
  return new Date(s.includes('T')||s.endsWith('Z')?s:`${s.replace(' ','T')}Z`);
};
async function isAuctioning(tx,id){return (await tx.query("SELECT id FROM auctions WHERE domain_id=? AND status='LIVE' FOR UPDATE",[id])).length>0;}
export async function createTransfer(uid,domainId,email){return transaction(async tx=>{const d=(await tx.query('SELECT * FROM domains WHERE id=? FOR UPDATE',[domainId]))[0];if(!d||Number(d.owner_id)!==Number(uid))fail('Domain not found',404);if(await isAuctioning(tx,domainId))fail('Domain has an active auction');const pending=(await tx.query("SELECT id FROM transfers WHERE domain_id=? AND status='PENDING' FOR UPDATE",[domainId]))[0];if(pending)fail('A transfer request is already pending for this domain',409);const to=(await tx.query('SELECT id FROM users WHERE email=?',[String(email).toLowerCase()]))[0];if(!to)fail('Receiver user not found',404);if(Number(to.id)===Number(uid))fail('Cannot transfer to yourself');const id=await tx.insert("INSERT INTO transfers(domain_id,sender_id,receiver_id,status) VALUES(?,?,?,'PENDING')",[domainId,uid,to.id]);return {id};});}
export async function transferAction(uid,id,decision){
  if(!['accept','reject'].includes(decision))fail('Invalid action');
  return transaction(async tx=>{
    const ref=(await tx.query('SELECT domain_id FROM transfers WHERE id=?',[id]))[0];
    if(!ref)fail('Transfer not found',404);
    const d=(await tx.query('SELECT * FROM domains WHERE id=? FOR UPDATE',[ref.domain_id]))[0];
    const t=(await tx.query('SELECT * FROM transfers WHERE id=? FOR UPDATE',[id]))[0];
    if(!t)fail('Transfer not found',404);
    if(Number(t.receiver_id)!==Number(uid))fail('Only the receiver may respond',403);
    if(t.status!=='PENDING')fail('Transfer is no longer pending',409);
    if(!d||Number(d.owner_id)!==Number(t.sender_id))fail('Transfer requester no longer owns this domain',409);
    if(await isAuctioning(tx,t.domain_id))fail('Domain has an active auction');
    if(decision==='accept'){
      await tx.query('UPDATE domains SET owner_id=? WHERE id=?',[uid,d.id]);
      await tx.query("UPDATE transfers SET status='REJECTED' WHERE domain_id=? AND status='PENDING' AND id<>?",[d.id,id]);
    }
    await tx.query('UPDATE transfers SET status=? WHERE id=?',[decision==='accept'?'ACCEPTED':'REJECTED',id]);
    return {status:decision==='accept'?'ACCEPTED':'REJECTED'};
  });
}
export async function auctionList(uid){await settleExpiredAuctions();return query("SELECT a.*,d.name,d.extension,(SELECT MAX(b.amount) FROM bids b WHERE b.auction_id=a.id) highest_bid FROM auctions a JOIN domains d ON d.id=a.domain_id WHERE a.status='LIVE' AND a.starts_at<=CURRENT_TIMESTAMP ORDER BY a.ends_at");}
export async function settleExpiredAuctions({onAuctionError}={}){
  const expired=await query("SELECT id FROM auctions WHERE status='LIVE' AND ends_at<=CURRENT_TIMESTAMP ORDER BY id");
  for(const {id} of expired){
    try{
      await transaction(async tx=>{
        const ref=(await tx.query('SELECT domain_id FROM auctions WHERE id=?',[id]))[0];
        if(!ref)return;
        const d=(await tx.query('SELECT * FROM domains WHERE id=? FOR UPDATE',[ref.domain_id]))[0];
        const a=(await tx.query('SELECT * FROM auctions WHERE id=? FOR UPDATE',[id]))[0];
        if(!a||a.status!=='LIVE'||parseDbDate(a.ends_at)>new Date())return;
        const b=(await tx.query('SELECT * FROM bids WHERE auction_id=? ORDER BY amount DESC,id ASC LIMIT 1 FOR UPDATE',[id]))[0];
        if(!b){await tx.query("UPDATE auctions SET status='UNSOLD' WHERE id=?",[id]);return;}
        const failed=payFail(),order=await tx.insert('INSERT INTO orders(user_id,domain_id,order_type,amount,status) VALUES(?,?,?,?,?)',[b.bidder_id,d.id,'TRANSFER_PURCHASE',b.amount,failed?'FAILED':'COMPLETED']);
        await tx.insert('INSERT INTO payments(order_id,amount,status) VALUES(?,?,?)',[order,b.amount,failed?'FAILED':'SUCCESS']);
        if(failed){await tx.query("UPDATE auctions SET status='UNSOLD' WHERE id=?",[id]);return;}
        await tx.query('UPDATE domains SET owner_id=? WHERE id=?',[b.bidder_id,d.id]);
        await tx.query("UPDATE auctions SET status='CLOSED' WHERE id=?",[id]);
      });
    }catch(error){
      if(!onAuctionError)throw error;
      onAuctionError(id,error);
    }
  }
}
export async function makeAuction(uid,domainId,b){
  await settleExpiredAuctions();
  return transaction(async tx=>{
    const d=(await tx.query('SELECT * FROM domains WHERE id=? FOR UPDATE',[domainId]))[0];
    if(!d||Number(d.owner_id)!==Number(uid))fail('Domain not found',404);
    if(d.expires_at&&domainStatus(d.expires_at)==='EXPIRED')fail('Expired domains cannot be auctioned');
    if(await isAuctioning(tx,domainId))fail('Domain already has an active auction');
    const pendingTransfer=(await tx.query("SELECT id FROM transfers WHERE domain_id=? AND status='PENDING' FOR UPDATE",[domainId]))[0];
    if(pendingTransfer)fail('Domain has a pending transfer',409);
    const start=new Date(b.starts_at),end=new Date(b.ends_at);
    const startPrice=Number(b.starting_price),minInc=Number(b.min_increment);
    if(!(start.getTime()>Date.now()-120000&&end>start&&Number.isFinite(startPrice)&&Number.isFinite(minInc)&&startPrice>0&&minInc>0&&startPrice<=99999999.99&&minInc<=99999999.99))fail('Auction times and prices are invalid');
    const id=await tx.insert("INSERT INTO auctions(domain_id,seller_id,starting_price,min_increment,starts_at,ends_at,status) VALUES(?,?,?,?,?,?,'LIVE')",[domainId,uid,money(startPrice),money(minInc),toDbDateTime(start),toDbDateTime(end)]);
    return {id};
  });
}
export async function placeBid(uid,id,amount){
  await settleExpiredAuctions();
  const bidAmount=Number(amount),bidCents=toCents(bidAmount);
  if(!Number.isFinite(bidAmount)||bidCents<=0||bidAmount>99999999.99)fail('Bid amount must be a positive number');
  return transaction(async tx=>{
    const a=(await tx.query('SELECT * FROM auctions WHERE id=? FOR UPDATE',[id]))[0];
    if(!a)fail('Auction not found',404);
    if(a.status!=='LIVE'||parseDbDate(a.ends_at)<=new Date()||parseDbDate(a.starts_at)>new Date())fail('Auction is not accepting bids',409);
    if(Number(a.seller_id)===Number(uid))fail('Seller cannot bid');
    const b=(await tx.query('SELECT amount FROM bids WHERE auction_id=? ORDER BY amount DESC,id ASC LIMIT 1 FOR UPDATE',[id]))[0];
    const minCents=b?toCents(b.amount)+toCents(a.min_increment):toCents(a.starting_price);
    if(bidCents<minCents)fail(`Minimum bid is ${money(minCents/100)}`);
    const normalizedBid=bidCents/100;
    const bid=await tx.insert('INSERT INTO bids(auction_id,bidder_id,amount) VALUES(?,?,?)',[id,uid,normalizedBid]);
    return {id:bid,minimumNext:money((bidCents+toCents(a.min_increment))/100)};
  });
}
export async function listUserAuctions(uid,kind){
  await settleExpiredAuctions();
  if(kind==='bids'||kind==='won'){
    const status=kind==='won'
      ?" AND a.status='CLOSED' AND ub.id=(SELECT winner.id FROM bids winner WHERE winner.auction_id=a.id ORDER BY winner.amount DESC,winner.id ASC LIMIT 1)"
      :" AND ub.id=(SELECT user_bid.id FROM bids user_bid WHERE user_bid.auction_id=a.id AND user_bid.bidder_id=? ORDER BY user_bid.amount DESC,user_bid.id ASC LIMIT 1)";
    const params=kind==='won'?[uid]:[uid,uid];
    return query(`SELECT a.*,d.name,d.extension,ub.amount bid_amount,(SELECT MAX(b.amount) FROM bids b WHERE b.auction_id=a.id) highest_bid FROM auctions a JOIN domains d ON d.id=a.domain_id JOIN bids ub ON ub.auction_id=a.id WHERE ub.bidder_id=?${status} ORDER BY a.ends_at DESC`,params);
  }
  const filter=kind==='listings'?'a.seller_id=?':'1=1';
  return query(`SELECT a.*,d.name,d.extension,(SELECT MAX(b.amount) FROM bids b WHERE b.auction_id=a.id) highest_bid FROM auctions a JOIN domains d ON d.id=a.domain_id WHERE ${filter} ORDER BY a.ends_at DESC`,kind==='listings'?[uid]:[]);
}
