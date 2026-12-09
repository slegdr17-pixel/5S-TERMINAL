const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
// All displayed quotes, depth and performance figures are intentionally illustrative preview data.
const points = [82,78,91,88,104,98,113,108,126,119,135,129,145,137,153,148,164,158,174,167,184,177,192,184,203,196,214,208,224,217,235,229,243,235,252,246,261,254,272,265,280,274,291,282,299,288,306,295,314,303,322,309,328,317,336,325,342,331,348,337,354,344,361,350,367,356,374,362,379,368,385,372,391,378,397,384,402,389,408,395];
function drawChart(){
  const line = points.map((y,i)=>`${i===0?"M":"L"} ${i*900/(points.length-1)} ${y*.78+12}`).join(" ");
  $("#linePath").setAttribute("d",line);
  $("#areaPath").setAttribute("d",line+" L900 330 L0 330Z");
  const ema = points.map((y,i)=>`${i===0?"M":"L"} ${i*900/(points.length-1)} ${(y*.78+32)}`).join(" ");
  $("#emaPath").setAttribute("d",ema);
  const group=$("#candleGroup"); group.innerHTML="";
  for(let i=0;i<45;i++){
    const x=8+i*19.7, base=255-i*3.5+Math.sin(i*1.8)*18, rise=Math.sin(i*.73)*10;
    const open=base+rise, close=open+(Math.sin(i*2.1)*17-2), high=Math.min(open,close)-8-Math.abs(Math.sin(i))*8, low=Math.max(open,close)+8+Math.abs(Math.cos(i))*7;
    const up=close<open, color=up?"#25d6b0":"#e85e72";
    const wick=document.createElementNS("http://www.w3.org/2000/svg","line");
    wick.setAttribute("x1",x+5);wick.setAttribute("x2",x+5);wick.setAttribute("y1",high);wick.setAttribute("y2",low);wick.setAttribute("stroke",color);wick.setAttribute("stroke-width","1.2");group.appendChild(wick);
    const rect=document.createElementNS("http://www.w3.org/2000/svg","rect");
    rect.setAttribute("x",x);rect.setAttribute("y",Math.min(open,close));rect.setAttribute("width","10");rect.setAttribute("height",Math.max(4,Math.abs(close-open)));rect.setAttribute("rx","1");rect.setAttribute("fill",color);group.appendChild(rect);
  }
}
drawChart();
const bids=[["312","25,481.75","25,482.25","276"],["278","25,481.50","25,482.50","334"],["421","25,481.25","25,482.75","398"],["395","25,481.00","25,483.00","447"],["210","25,480.75","25,483.25","511"]];
$("#bookRows").innerHTML=bids.map(r=>`<div class="book-row"><span>${r[0]}</span><span class="bid">${r[1]}</span><span class="ask">${r[2]}</span><span>${r[3]}</span></div>`).join("");
// Navigation switches are preview placeholders, not separate functioning products yet.
$$("[data-view]").forEach(btn=>btn.addEventListener("click",()=>{
  const view=btn.dataset.view;
  $$("[data-view]").forEach(el=>el.classList.toggle("active",el===btn));
  if(view!=="terminal"){
    const names={quant:"Quant Engine",liquidity:"Liquidity",institutional:"Institutional",intelligence:"AI Intelligence",developer:"Developer Network"};
    $("#instrumentName").textContent=names[view]||"5S Terminal";
    $("#aiResponse").textContent=`${names[view]||"This module"} is part of the 5S development roadmap. This preview currently demonstrates the Terminal workspace.`;
  } else {
    $("#instrumentName").textContent="NASDAQ 100 · NQ";
    $("#aiResponse").textContent="AI assistant connection not enabled in this preview.";
  }
  if(window.innerWidth<=760) $("#sidebar").classList.remove("open");
}));
$("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$$(".timeframes button").forEach(btn=>btn.addEventListener("click",()=>{
  $$(".timeframes button").forEach(b=>b.classList.remove("selected"));btn.classList.add("selected");
  $("#aiResponse").textContent=`Chart timeframe set to ${btn.textContent}. Price series remains illustrative preview data.`;
}));
$$(".tabs button").forEach(btn=>btn.addEventListener("click",()=>{
  $$(".tabs button",btn.parentElement).forEach(b=>b.classList.remove("active"));btn.classList.add("active");
  if(btn.closest(".analytics-panel")) $(".analytics-disclaimer").textContent=`${btn.textContent} view selected · illustrative metrics only`;
}));
const marketRows=[...$("#marketList").children];
$("#instrumentSearch").addEventListener("input",e=>{
  const q=e.target.value.toLowerCase();
  marketRows.forEach(row=>row.style.display=row.textContent.toLowerCase().includes(q)?"grid":"none");
  $$(".ticker-item").forEach(item=>item.style.opacity=!q||item.textContent.toLowerCase().includes(q)?"1":".25");
});
$("#aiForm").addEventListener("submit",e=>{
  e.preventDefault();const q=$("#aiInput").value.trim();if(!q)return;
  $("#aiResponse").textContent="Preview only: the 5S AI service is not connected yet. This prompt has not been sent to an AI model.";
  $("#aiInput").value="";
});
function updateClock(){const d=new Date();$("#clock").textContent=d.toISOString().slice(11,19)+" UTC";}
updateClock();setInterval(updateClock,1000);

const macroGrid=$("#macroGrid");
const fmtValue=(n)=>n===null||n===undefined?"—":Number(n).toLocaleString("en-US",{maximumFractionDigits:3});
async function loadMacro(){
  const state=$("#macroState"),updated=$("#macroUpdated"),refresh=$("#refreshMacro");
  state.textContent="FETCHING PUBLIC DATA…";state.classList.remove("ok");refresh.disabled=true;
  macroGrid.innerHTML='<div class="macro-loading">Requesting observations from public data providers…</div>';
  try{
    const response=await fetch("/api/macro",{headers:{"Accept":"application/json"}});
    if(!response.ok)throw new Error("Data API returned HTTP "+response.status);
    const payload=await response.json();
    if(!payload.ok)throw new Error("No macro observations were returned");
    macroGrid.innerHTML=payload.data.map(item=>`<article class="macro-card"><small>${item.label}</small><b>${fmtValue(item.value)} ${item.unit||""}</b><em>${item.period||"Period unavailable"}</em><span>${item.source} · ${item.country||"Reference series"}</span></article>`).join("");
    $("#providerList").innerHTML=payload.providers.map(p=>`<span class="provider-chip ${p.status}"><i></i>${p.name}: ${p.status.replaceAll("_"," ")}</span>`).join("");
    state.textContent="DATA RESPONSE RECEIVED";state.classList.add("ok");
    updated.textContent="Updated "+new Date(payload.generated_at).toLocaleString();
    $("#macroFoot").textContent=payload.disclaimer+(payload.errors.length?" · Issues: "+payload.errors.map(e=>e.provider).join(", "):"");
  }catch(error){
    state.textContent="DATA CONNECTION ERROR";updated.textContent=error.message;
    macroGrid.innerHTML='<div class="macro-loading">Unable to retrieve macro data. Check the deployment and try again.</div>';
    $("#providerList").innerHTML="";
  }finally{refresh.disabled=false;}
}
$("#refreshMacro").addEventListener("click",loadMacro);
loadMacro();
