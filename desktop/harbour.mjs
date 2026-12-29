// 维多利亚港概念沙盘：岸线、建筑及标高均为手绘示意，非实测。
export function harbour() {
  const features = []
  // 以港心为原点，东、北向米数近似换算为 WGS84 经纬度。
  const lngLat = ([x, y]) => [
    +(114.165 + x / 103050).toFixed(7), +(22.29 + y / 110750).toFixed(7)
  ]
  function add(name, kind, type, coordinates, color, height, base, floors = 0, width = 0, size) {
    const properties = { name, kind, height, base, width, color, floors }
    if (size) properties.size = size
    features.push({ type: 'Feature', properties, geometry: { type, coordinates } })
  }
  function polygon(name, points, color, height, base = 0, floors = 0) {
    const ring = points.map(lngLat)
    const winding = points.reduce((sum, [x, y], i) => {
      const [u, v] = points[(i + 1) % points.length]
      return sum + x * v - u * y
    }, 0)
    if (winding < 0) ring.reverse()
    ring.push([...ring[0]])
    add(name, floors ? 'building' : 'area', 'Polygon', [ring], color, height, base, floors)
  }
  function part(name, x, y, w, d, height, base, color, kind = 'box') {
    add(name, kind, 'Point', lngLat([x, y]), color, height, base, 0, 0, [w, d, height])
  }
  function road(name, points, width = 26) {
    add(name, 'road', 'LineString', points.map(lngLat), '#657788', 0.5, 5, 0, width)
  }
  const bevel = (x, y, w, d, r = 8) => [
    [x-w+r,y-d], [x+w-r,y-d], [x+w,y-d+r], [x+w,y+d-r],
    [x+w-r,y+d], [x-w+r,y+d], [x-w,y+d-r], [x-w,y-d+r]
  ]

  polygon('维多利亚港', bevel(0, 0, 4200, 3250, 100), '#246b89', 2, -2)
  polygon('香港岛北岸', [
    [-4200,-80], [-3250,-140], [-2670,-280], [-2100,-260], [-1700,-480],
    [-1060,-560], [-860,-435], [-400,-445], [-100,-610], [610,-745],
    [850,-740], [870,-490], [1290,-520], [1390,-800], [2150,-860],
    [2500,-720], [2560,-1040], [3020,-1020], [3120,-690], [3550,-420],
    [4200,-295], [4200,-3150], [4100,-3250], [-4100,-3250], [-4200,-3150]
  ], '#aac1b3', 5)
  polygon('九龙半岛', [
    [-2160,3250], [-2050,2480], [-1460,2300], [-1400,1510], [-920,1360],
    [-650,1510], [-470,1260], [-460,650], [-220,640], [-180,480],
    [350,450], [780,570], [1270,880], [1520,1160], [1450,1490],
    [2060,1670], [2840,1520], [3250,1660], [3460,2150], [4100,2740],
    [4200,3150], [4100,3250]
  ], '#b6c7ba', 5)
  for (const [name, x, y, w, d, h] of [
    ['太平山', -2450,-2450,1630,755,540], ['马己仙峡', -250,-2690,1080,530,350],
    ['渣甸山', 2330,-2520,1510,670,420], ['何文田山', 2200,2740,940,490,160]
  ]) {
    const ridge = [[-1,0],[-.7,.7],[-.3,.74],[.1,1],[.6,.55],[1,.1],[.67,-.6],[0,-1],[-.6,-.7]]
    ;['#527f70','#609377','#72a584','#88b790','#9bc69f'].forEach((color, i) => {
      const scale = 1 - i * .2
      polygon(name, ridge.map(([u,v]) => [x+w*u*scale, y+d*v*scale]), color, h/5, 5+i*h/5)
    })
  }

  road('干诺道中', [[-4090,-440],[-2800,-620],[-1630,-860],[-820,-910],[20,-940],[820,-1080]], 38)
  road('告士打道', [[820,-1080],[2140,-1160],[2910,-1270],[3430,-890],[4120,-680]], 40)
  road('皇后大道', [[-4060,-1090],[-2230,-1330],[-610,-1490],[740,-1630],[2730,-1650],[4080,-1300]])
  road('广东道', [[-80,550],[-115,1430],[-360,2030],[-370,3160]])
  road('弥敦道', [[390,530],[440,1650],[490,3170]], 36)
  road('梳士巴利道', [[-135,605],[370,610],[890,810],[1260,1090],[1350,1510]])
  road('柯士甸道', [[-1260,1620],[-730,1700],[510,1720],[1560,1810],[2850,1940]])
  polygon('九龙公园', bevel(130,1250,194,330,70), '#639e78', 1, 5)
  polygon('添马公园', bevel(290,-795,184,75,28), '#79b583', 1, 5)

  const glass = ['#91b6c4','#abc7cb','#779caf','#d5d2bf','#8da6b7','#b4c0cc']
  function block(name, x, y, cols, rows, rise) {
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = i * 7 + j * 13 + i * j
        const floors = 6 + (k * 5 + i) % rise
        polygon(name, bevel(x+i*154, y+j*148, 42+k%14, 38+k%17),
          glass[k%glass.length], floors*4, 5, floors)
      }
    }
  }
  block('上环', -3640,-990,12,2,26)
  block('中环', -1730,-1250,8,2,43)
  block('金钟', 80,-1370,5,2,36)
  block('湾仔', 950,-1480,10,2,33)
  block('铜锣湾', 3150,-1230,6,2,28)
  block('尖沙咀', 55,755,2,1,22)
  block('尖东', 600,1030,4,4,22)
  block('佐敦', -90,1930,3,7,24)
  block('油麻地', 690,1950,4,7,25)
  block('西九龙', -1300,2130,5,2,44)
  block('红磡', 1850,2090,9,1,23)

  const silver = '#dce9e8', teal = '#47849d', gold = '#e7b963'
  // 西九龙方形玻璃主塔与中环收分、开叉的塔冠。
  polygon('环球贸易广场基座', bevel(-1010,1490,146,90,28), '#849cac', 26, 5, 4)
  polygon('环球贸易广场', bevel(-1010,1490,56,56,14), '#537f9d', 425, 31, 24)
  part('环球贸易广场天际观景层', -1010,1490,104,104,28,456, silver)
  for (const dx of [-43,43]) {
    part('环球贸易广场竖肋', -1010+dx,1435,7,6,453,31, '#9cc6db')
  }
  polygon('国际金融中心商场', bevel(-655,-685,195,96,32), silver, 25, 5, 5)
  polygon('国际金融中心二期', bevel(-655,-685,52,51,24), teal, 330, 30, 24)
  polygon('国金中心塔冠', bevel(-655,-685,45,44,21), '#8ec0ce', 34, 360, 4)
  for (const dx of [-25,25]) {
    part('国金中心冠翼', -655+dx,-685,14,60,23,394, silver)
  }

  // 四个三角棱柱沿对角线逐级退台。
  const corners = [[-455,-1310],[-345,-1310],[-345,-1200],[-455,-1200]]
  const heights = [155,205,259,305]
  corners.forEach((p, i) => {
    polygon('中银大厦', [p,corners[(i+1)%4],[-400,-1255]],
      ['#38648d','#719bc1','#42749b','#95bed1'][i], heights[i], 5, 12)
  })
  for (const y of [-1280,-1230]) part('中银大厦双桅', -440,y,4,4,62,310, silver,'cylinder')
  polygon('香港会议展览中心', bevel(1080,-690,185,134,60), '#658ca3', 32, 5, 4)
  for (let i = 0; i < 4; i++) {
    const span = 195 - i*37
    polygon('会展飞翼屋顶', [[1080-span,-745],[1080,-535-i*25],[1080+span,-745],[1080,-795]],
      i%2 ? '#c4d9de' : silver, 8, 37+i*8)
  }
  part('尖沙咀钟楼', -145,530,19,19,35,5,'#bc7959')
  part('钟楼表盘层', -145,530,21,21,8,40, silver)
  part('钟楼顶', -145,530,12,12,6,48, '#49887b','cylinder')

  for (const x of [-1040,-925,-810,-695,-580]) {
    part('中环码头', x,-432,52,264,6,0,'#a6b6bd')
    part('候船厅', x,-400,40,145,12,6,silver)
  }
  part('天星码头', -240,540,74,230,7,0,'#94a8a9')
  for (const [x,y] of [[-2450,540],[-380,65],[610,-200],[1670,620],[3000,110]]) {
    polygon('维港渡轮', [[x-53,y],[x-36,y+13],[x+36,y+13],[x+53,y],[x+36,y-13],[x-36,y-13]],
      '#26745e', 5)
    part('渡轮客舱', x,y,72,22,7,5,silver)
    part('渡轮烟囱', x-12,y,7,7,5,12,gold,'cylinder')
  }
  return { type: 'FeatureCollection', features }
}
