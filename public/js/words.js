// Last Word: one short sentence for a fallen Rival Boss, from ready words. Every opening goes with every ending, in both languages.
// English reads opening + action + how. Turkish reads opening + how + action.
export const WORDS=[
 [['Old enemy:','Eski düşman:'],['Sleep now:','Artık uyu:'],['Remember this:','Bunu unutma:'],['Giant of the dark:','Karanlığın devi:'],['No hard feelings:','Gücenme:'],['For everyone who fell:','Düşen herkes için:'],['Tell the others:','Diğerlerine söyle:'],['Goodbye:','Elveda:']],
 [['we danced','dans ettik'],['we fought','savaştık'],['we kept dodging','kaçmayı bırakmadık'],['we stood together','birlikte durduk'],['we did not blink','gözümüzü kırpmadık'],['we laughed','güldük'],['we held our breath','nefesimizi tuttuk'],['we followed our Echoes','Yankılarımızın peşinden gittik'],['we learned your steps','adımlarını öğrendik'],['we came back','geri döndük']],
 [['until the very end','en sonuna kadar'],['with one heart left','tek canla'],['in the dark','karanlıkta'],['a hair away from you','sana kıl payı uzakta'],['night after night','her gece'],['without fear','korkusuzca'],['for each other','birbirimiz için'],['to the last beat','son vuruşa kadar'],['as if it were easy','kolaymış gibi'],['one near miss at a time','kıl payı geçe geçe']],
];
export const okWords=w=>Array.isArray(w)&&w.length===3&&w.every((x,i)=>Number.isInteger(x)&&x>=0&&x<WORDS[i].length);
export const sentence=(w,tr)=>{const p=w.map((x,i)=>WORDS[i][x][tr?1:0]);return(tr?[p[0],p[2],p[1]]:p).join(' ')+'.'};
