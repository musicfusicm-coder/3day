export const locales=['ru','en','hy'];
export const pick=(v,l)=>v[locales.indexOf(l)]||v[0];
export const works=[
['hinge',['Прецизионный шарнир','Precision hinge','Ճշգրիտ ծխնի'],'mechanical','hinge','01'],
['ring',['Ажурное кольцо','Openwork ring','Ժանեկաձև մատանի'],'jewelry','ring','02'],
['enclosure',['Промышленный корпус','Industrial enclosure','Արդյունաբերական պատյան'],'product','enclosure','03'],
['sculpture',['Пластика формы','Study in form','Ձևի ուսումնասիրություն'],'organic','sculpture','04'],
['band',['Гранёный обод','Faceted band','Նիստավոր օղակ'],'jewelry','band','05'],
['vessel',['Спиральный сосуд','Helical vessel','Պարուրաձև անոթ'],'organic','vessel','06']];
export const categories={all:['Все работы','All projects','Բոլոր նախագծերը'],mechanical:['Механика','Mechanical','Մեխանիկա'],jewelry:['Ювелирный CAD','Jewelry CAD','Ոսկերչական CAD'],product:['Промдизайн','Product design','Արդյունաբերական դիզայն'],organic:['Органика','Organic','Օրգանական ձևեր']};
export const langs={ru:'Русский',hy:'Հայերեն',en:'English'};
