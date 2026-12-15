// New orders only; neither historical order amounts nor refund records are changed.
export function approvedMotionSalePrice(env:Record<string,string|undefined>):2|null{
 return env.SIGDUEL_LIVE_PAYMENTS_ENABLED==="true" &&
 env.CREATOR_MOTION_SALES_APPROVED==="true" &&
 Number(env.CREATOR_MOTION_PRICE_USD)===2 ? 2 : null;
}
