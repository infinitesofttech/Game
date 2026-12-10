"use strict";
/* words (English / Hindi / Gujarati) and saved settings */
const $=id=>document.getElementById(id);
/* ================= i18n ================= */
let lang=+localStorage.lang||0;
const T={
title:["PATANG KAPO CHE","पतंग कपो छे","પતંગ કપો છે"],subtitle:["Uttarayan Kite Battle","उत्तरायण पतंग युद्ध","ઉત્તરાયણ પતંગ યુદ્ધ"],
play:["PLAY NOW","अभी खेलें","હમણાં રમો"],shop:["SHOP","दुकान","દુકાન"],missions:["MISSIONS","मिशन","મિશન"],board:["RANKING","रैंकिंग","રેન્કિંગ"],friends:["FRIENDS","दोस्त","મિત્રો"],settings:["SETTINGS","सेटिंग्स","સેટિંગ્સ"],
back:["◀ BACK","◀ वापस","◀ પાછળ"],loadingT:["Loading...","लोड हो रहा है...","લોડ થઈ રહ્યું છે..."],
guest:["PLAY AS GUEST","मेहमान बनकर खेलें","મહેમાન તરીકે રમો"],loginH:["No account needed. Tap Play as guest.","अकाउंट ज़रूरी नहीं। मेहमान बनकर खेलें।","એકાઉન્ટ જરૂરી નથી. મહેમાન તરીકે રમો."],
profileT:["Create your player","अपना प्लेयर बनाएं","તમારો પ્લેયર બનાવો"],name:["Your name","आपका नाम","તમારું નામ"],start:["START","शुरू","શરૂ"],
modeT:["Select Game Mode","गेम मोड चुनें","ગેમ મોડ પસંદ કરો"],freefly:["Free Fly","फ्री फ्लाई","ફ્રી ફ્લાય"],freeflyD:["No opponents","कोई विरोधी नहीं","કોઈ વિરોધી નહીં"],battle:["Offline Battle","ऑफ़लाइन युद्ध","ઓફલાઇન યુદ્ધ"],battleD:["Fight AI kites","AI पतंगों से लड़ें","AI પતંગ સાથે લડો"],onl:["Online Battle","ऑनलाइन युद्ध","ઓનલાઇન યુદ્ધ"],room:["Private Room","प्राइवेट रूम","પ્રાઇવેટ રૂમ"],soon:["Coming soon","जल्द आ रहा है","જલ્દી આવશે"],training:["Training","प्रशिक्षण","તાલીમ"],trainingD:["Learn the controls","कंट्रोल सीखें","કંટ્રોલ શીખો"],
setupT:["Choose your gear","अपना सामान चुनें","તમારો સામાન પસંદ કરો"],kite:["Kite","पतंग","પતંગ"],string:["String","डोर","દોરી"],env:["Environment","वातावरण","વાતાવરણ"],
cotton:["Cotton","सूती","સૂતરી"],manja:["Manja","मांझा","માંજો"],glass:["Glass coat","कांच-लेपित","કાચ-પાયેલી"],e0:["Rooftop Sunset","छत सूर्यास्त","છત સૂર્યાસ્ત"],e1:["Uttarayan Day","उत्तरायण दिन","ઉત્તરાયણ દિવસ"],e2:["Village","गांव","ગામડું"],
offline:["Demo mode (backend not running): data is not saved.","डेमो मोड (बैकएंड बंद): डेटा सेव नहीं होगा।","ડેમો મોડ (બેકએન્ડ બંધ): ડેટા સેવ નહીં થાય."],
buy:["BUY","खरीदें","ખરીદો"],equip:["EQUIP","चुनें","પસંદ કરો"],equipped:["EQUIPPED","चुना हुआ","પસંદ કરેલ"],locked:["LOCKED","बंद","બંધ"],unlock:["unlock Lv","अनलॉक स्तर","અનલોક સ્તર"],no_coins:["Not enough coins","पर्याप्त सिक्के नहीं","પૂરતા સિક્કા નથી"],coins:["Coins","सिक्के","સિક્કા"],level:["Lv","स्तर","સ્તર"],
pull:["PULL","खींचें","ખેંચો"],push:["PUSH","ढील दें","ઢીલ આપો"],find:["FIND KITE","पतंग ढूंढें","પતંગ શોધો"],paused:["PAUSED","रुका हुआ","થોભાવ્યું"],resume:["RESUME","जारी रखें","ચાલુ રાખો"],quit:["QUIT TO HOME","होम पर जाएं","હોમ પર જાઓ"],
win:["VO KAAPYO!","वो काटा!","વો કાપ્યો!"],lose:["KITE CUT","पतंग कट गई","પતંગ કપાઈ ગઈ"],rematch:["REMATCH","फिर खेलें","ફરી રમો"],home:["HOME","होम","હોમ"],calc:["Calculating rewards...","इनाम गिने जा रहे हैं...","ઇનામ ગણાય છે..."],
daily:["DAILY REWARD","दैनिक इनाम","દૈનિક ઇનામ"],claim:["CLAIM","लें","મેળવો"],claimed:["CLAIMED","ले लिया","મેળવ્યું"],streak:["Day streak","लगातार दिन","સતત દિવસ"],
m_play_3:["Play 3 matches","3 मैच खेलें","3 મેચ રમો"],m_win_1:["Win a match","एक मैच जीतें","એક મેચ જીતો"],m_cut_3:["Cut 3 kites","3 पतंग काटें","3 પતંગ કાપો"],m_catch_1:["Catch a loose kite","कटी पतंग लूटें","કપાયેલી પતંગ લૂંટો"],
wind:["Wind","हवा","પવન"],alt:["Alt","ऊंचाई","ઊંચાઈ"],str:["String","डोर","દોરી"],tension:["Tension","तनाव","તણાવ"],score:["Score","अंक","ગુણ"],cuts:["Cuts","कटे","કપાયા"],catches:["Catches","लूटे","લૂંટ્યા"],time:["Time","समय","સમય"],
tip1:["Tap the sky or swipe sideways to turn your kite","आसमान छुएं या आड़ा स्वाइप करके पतंग घुमाएं","આકાશ પર ટેપ કરો કે આડું સ્વાઇપ કરી પતંગ ફેરવો"],tip2:["Swipe down to pull · swipe up to give string","खींचने के लिए नीचे, ढील के लिए ऊपर स्वाइप","ખેંચવા નીચે, ઢીલ આપવા ઉપર સ્વાઇપ"],tip3:["Cross a string and keep pulling to cut it","डोर पार करें और खींचते रहें","દોરી ક્રોસ કરીને ખેંચતા રહો"],
cutmsg:["KITE CUT!","पतंग कटी!","પતંગ કપાઈ!"],catchmsg:["LOOT! +50","लूट लिया! +50","લૂંટી લીધી! +50"],short:["Match too short: no reward (min 15 s)","मैच बहुत छोटा: इनाम नहीं (कम से कम 15 सेकंड)","મેચ બહુ ટૂંકી: ઇનામ નહીં (ઓછામાં ઓછી 15 સેકંડ)"],
sens:["Control sensitivity","कंट्रोल संवेदनशीलता","કંટ્રોલ સંવેદનશીલતા"],sfx:["Sound","ध्वनि","અવાજ"],gfx:["Graphics","ग्राफिक्स","ગ્રાફિક્સ"],lang:["Language","भाषा","ભાષા"],on:["ON","चालू","ચાલુ"],off:["OFF","बंद","બંધ"],hi:["High","उच्च","ઉચ્ચ"],lo:["Low","निम्न","નીચું"],
frB:["Friends & private rooms","दोस्त और प्राइवेट रूम","મિત્રો અને પ્રાઇવેટ રૂમ"],frS:["Create a room and send the code to your friends.","रूम बनाएं और कोड दोस्तों को भेजें।","રૂમ બનાવો અને કોડ મિત્રોને મોકલો."],pts:["pts","अंक","ગુણ"]};
Object.assign(T,{fest:["Festival","त्योहार","ફેસ્ટિવલ"],multi:["Multiplayer","मल्टीप्लेयर","મલ્ટીપ્લેયર"],musicT:["Music","संगीत","સંગીત"],onlD:["Play anyone","किसी के भी साथ","કોઈ પણ સાથે"],roomD:["Play friends","दोस्तों के साथ","મિત્રો સાથે"],
quick:["QUICK MATCH","तुरंत मैच","ઝટપટ મેચ"],create:["CREATE ROOM","रूम बनाएं","રૂમ બનાવો"],join:["JOIN","जुड़ें","જોડાઓ"],codeT:["Room code","रूम कोड","રૂમ કોડ"],share:["SHARE CODE","कोड भेजें","કોડ મોકલો"],copied:["Copied. Send it to your friend.","कॉपी हो गया। दोस्त को भेजें।","કોપી થયું. મિત્રને મોકલો."],
waiting:["Waiting for another player…","दूसरे खिलाड़ी का इंतज़ार…","બીજા ખેલાડીની રાહ…"],starting:["Starting soon…","अभी शुरू होगा…","હમણાં શરૂ થશે…"],hostwait:["Waiting for the host to start…","होस्ट के शुरू करने का इंतज़ार…","હોસ્ટ શરૂ કરે તેની રાહ…"],leave:["LEAVE","बाहर निकलें","બહાર નીકળો"],again:["PLAY AGAIN","फिर खेलें","ફરી રમો"],go:["KAI PO CHE!","काय पो छे!","કાયપો છે!"],
no_room:["No room with that code","इस कोड का कोई रूम नहीं","આ કોડનો કોઈ રૂમ નથી"],room_closed:["That room is full or already playing","रूम भर गया या खेल शुरू हो गया","રૂમ ભરાઈ ગયો કે રમત શરૂ થઈ ગઈ"],need_players:["Wait for one more player","एक और खिलाड़ी का इंतज़ार करें","એક વધુ ખેલાડીની રાહ જુઓ"],speed:["Speed","रफ़्तार","ઝડપ"],power:["Cut","काट","કાપ"],tough:["Strength","मज़बूती","મજબૂતી"],restart:["RESTART","दोबारा शुरू","ફરી શરૂ"],screenT:["Screen","स्क्रीन","સ્ક્રીન"],portrait:["Portrait","खड़ी","ઊભી"],landscape:["Landscape","आड़ी","આડી"],losetip:["Pull when your string crosses theirs.","डोर क्रॉस होते ही खींचें।","દોરી ક્રોસ થાય ત્યારે ખેંચો."],login:["LOGIN","लॉगिन","લૉગિન"],register:["REGISTER","रजिस्टर","રજિસ્ટર"],logout:["Logout?","लॉगआउट?","લૉગઆઉટ?"],
user:["Username","यूज़रनेम","યુઝરનેમ"],pass:["Password","पासवर्ड","પાસવર્ડ"],stageT:["Select stage","स्टेज चुनें","સ્ટેજ પસંદ કરો"],target:["TARGET","लक्ष्य","ટાર્ગેટ"],next:["NEXT LEVEL","अगला लेवल","આગલું લેવલ"],lines:["Lines","डोर","દોરી"],
bad_login:["Wrong username or password","गलत नाम या पासवर्ड","ખોટું નામ કે પાસવર્ડ"],invalid_username:["Username: 3 to 30 letters","नाम 3 से 30 अक्षर","નામ 3 થી 30 અક્ષર"],weak_password:["Use a longer, harder password (8+)","मज़बूत पासवर्ड रखें (8+)","મજબૂત પાસવર્ડ રાખો (8+)"],username_taken:["That username is taken","यह नाम लिया जा चुका है","આ નામ લેવાઈ ગયું છે"],
howT:["HOW TO PLAY","कैसे खेलें","કેવી રીતે રમવું"],howDown:["Swipe down","नीचे स्वाइप","નીચે સ્વાઇપ"],howMove:["Turn kite","पतंग घुमाएं","પતંગ ફેરવો"],howTap:["Tap the sky","आसमान छुएं","આકાશ પર ટેપ"],howUp:["Swipe up","ऊपर स्वाइप","ઉપર સ્વાઇપ"],
howSide:["Swipe sideways also turns the nose. Pull and the kite runs where its nose points. Cross a string and keep pulling to cut it!","आड़ा स्वाइप भी पतंग घुमाता है। खींचने पर पतंग अपनी नोक की दिशा में जाती है। डोर पार करें और खींचते रहें!","આડું સ્વાઇપ પણ પતંગ ફેરવે. ખેંચો એટલે પતંગ માથાની દિશામાં જાય. દોરી ક્રોસ કરી ખેંચતા રહો તો કપાય!"],
cutting:["CUTTING!","कट रही है!","કપાય છે!"],
needsrv:["Server is not running","सर्वर बंद है","સર્વર બંધ છે"],replay:["Beat the previous level first","पहले पिछला लेवल जीतें","પહેલા આગલું લેવલ જીતો"]});
const t=k=>(T[k]||[k])[lang]||T[k][0];
const LANGNAME=["English","हिन्दी","ગુજરાતી"];

/* ================= settings / profile ================= */
const S=Object.assign({sens:1,sfx:1,music:1,gfx:1,name:"",avatar:"🪁",country:"India",kite:"basic",str:0,env:0,tint:0,stage:0,unlocked:1,design:0,logged:0},JSON.parse(localStorage.pkc_settings||"{}"));
const saveS=()=>localStorage.pkc_settings=JSON.stringify(S);

const TARGETS=[3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,12],CITIES=["Ahmedabad","Delhi","Jaipur","Jodhpur","Jaisalmer","Udaipur","Varanasi","Pushkar"];
const stageName=i=>CITIES[i%CITIES.length]+" "+(Math.floor(i/CITIES.length)+1);
const stageLook=i=>{S.env=i%CITIES.length;S.tint=Math.floor(i/CITIES.length)%3};
