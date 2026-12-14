const originals={snow:'Snow day',unicorn:'Magic rainbow',sea:'Under the sea',cat:'Teacup kitten',castle:'Royal castle',dino:'Dino garden',balloon:'Up and away',blank:'Free drawing'}
const christmas={"santa":"Hello Santa","tree":"Christmas tree","ginger":"Gingerbread house","penguin":"Penguin post","koala":"Christmas koala","snowman":"Snowy friend","stocking":"Surprise stocking","beach":"Beach Christmas","puppy":"Puppy present","elf":"Elf workshop","owl":"Winter owl","wreath":"Bunny wreath","train":"Christmas train","globe":"Snow globe","cocoa":"Cosy cocoa","fairy":"Christmas fairy","sleigh":"Santa’s sleigh","catmas":"Tinsel kitten","bells":"Jingle bells","roo":"Kangaroo Christmas"}
const unicorns={
  umoony:'Moonbeam dreams',
  usurf:'Surfing safari',
  ucupcake:'Cupcake party',
  uflower:'Butterfly garden',
  ucloud:'Flying high',
  uice:'Ice skating',
  umermaid:'Undersea magic',
  uspace:'Space explorer',
  uartist:'Little artist',
  uxmas:'Christmas sparkle'
}
const grownups={
  stag:'Stag of stars',
  harbour:'Christmas Harbour',
  paperstar:'Paper star lanterns',
  foxglove:'Fox in the frost',
  toytown:'The toy shop',
  mandala:'Crystal mandala',
  wattle:'Bush Christmas',
  teaparty:'Festive high tea',
  carol:'Carols by candlelight',
  northern:'Northern lights',
  cracker:'The nutcracker',
  pear:'Partridge in a pear tree',
  carousel:'Midnight carousel',
  gingertown:'Sugarplum village',
  turtlefest:'Christmas reef',
  poinsettia:'Poinsettia bouquet',
  cuckoo:'The cuckoo clock',
  doves:'Doves of peace',
  cottage:'Fireside reading',
  bauble:'World in a bauble'
}
export const collections={originals,christmas,unicorns,grownups}
export const pages=Object.assign({},...Object.values(collections))
