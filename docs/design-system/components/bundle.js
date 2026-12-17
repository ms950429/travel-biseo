/* @ds-bundle: {"format": 4, "namespace": "TravelSecretary", "components": [{"name": "Logo"}, {"name": "Character"}, {"name": "Button"}, {"name": "Badge"}, {"name": "Chip"}, {"name": "Segment"}, {"name": "Toggle"}, {"name": "Input"}, {"name": "TimeSelect"}, {"name": "CountryChoice"}, {"name": "OptionChips"}, {"name": "ChecklistItem"}, {"name": "DateGroup"}, {"name": "Progress"}, {"name": "TripCard"}, {"name": "TripRow"}, {"name": "Header"}, {"name": "InAppBanner"}, {"name": "PushNotification"}, {"name": "NotificationPrompt"}, {"name": "AlertSettingRow"}, {"name": "Dialog"}, {"name": "Notice"}, {"name": "EmptyState"}, {"name": "HomeScreenGuide"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  var Fragment = React.Fragment;
  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) { if (arguments[i]) out.push(arguments[i]); }
    return out.join(' ');
  }

  // 두 문장 이상이면 문장 사이에서 줄을 바꾼다(글자는 그대로). ". " 뒤에서 나눈다
  function Sentences(p) {
    return h(Fragment, null, p.text.split(/(?<=\.) /).map(function (t, i) { return h('span', { key: i }, i ? h('br') : null, t); }));
  }

  /* ---------- 아이콘 (2px 선, currentColor) ---------- */
  var ICONS = {
    bell: ['M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 01-3.4 0'],
    chevronRight: ['M9 5l7 7-7 7'],
    chevronDown: ['M6 9l6 6 6-6'],
    chevronUp: ['M18 15l-6-6-6 6'],
    check: ['M20 6L9 17l-5-5'],
    plus: ['M12 5v14', 'M5 12h14'],
    list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
    share: ['M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8', 'M16 6l-4-4-4 4', 'M12 2v13'],
    calendar: ['M3 6a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2z', 'M16 2v4', 'M8 2v4', 'M3 10h18'],
    bellOff: ['M13.7 21a2 2 0 01-3.4 0', 'M18.6 13A17.9 17.9 0 0118 8', 'M6.3 6.3A6 6 0 006 8c0 7-3 9-3 9h14', 'M18 8a6 6 0 00-9.3-5', 'M2 2l20 20'],
    settings: ['M12 15a3 3 0 100-6 3 3 0 000 6z', 'M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z']
  };
  function Icon(p) {
    var size = p.size || 20;
    return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: p.strokeWidth || 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', className: p.className },
      (ICONS[p.name] || []).map(function (d, i) { return h('path', { key: i, d: d }); }));
  }
  function CheckMark(p) {
    return h('svg', { width: p.size || 16, height: p.size || 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'M3 8.5l3.2 3.2L13 4.8', stroke: p.color || '#fff', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' }));
  }

  /* ---------- 로고 (원본 SVG 경로 그대로) ---------- */
  var LOGO_NAVY = 'M699.9,670.5C668.8,666.2 639.3,649.9 621.2,627.0C587.5,584.1 605.0,514.1 655.0,491.8C658.6,490.2 664.6,487.3 668.5,485.5C677.8,481.0 689.6,478.2 706.0,476.9C722.0,475.6 724.4,475.0 724.8,472.4C725.1,470.0 720.7,459.7 717.6,455.5C711.0,446.8 711.5,455.6 711.5,350.0C711.5,241.4 710.6,250.8 721.5,239.5C736.2,224.3 755.5,225.1 769.3,241.5C778.1,252.0 778.5,253.8 778.5,288.5C778.5,324.6 778.9,325.6 794.5,325.4C811.8,325.1 812.5,323.7 812.1,290.1C811.7,249.6 814.7,241.4 834.0,231.5C838.6,229.1 853.1,229.0 857.5,231.2C870.2,237.9 876.2,245.1 877.9,256.1C879.2,264.2 879.2,442.3 878.0,453.9C873.9,491.1 821.9,493.7 813.6,457.1C812.4,451.7 812.0,444.2 812.0,424.8C811.9,390.5 810.2,387.1 793.0,387.0C779.6,387.0 778.6,389.4 778.5,421.0C778.5,450.7 778.5,450.7 764.8,464.2C752.9,476.0 753.1,477.1 769.0,481.5C774.2,482.9 780.5,485.3 783.0,486.7C785.5,488.0 790.1,490.2 793.3,491.5C809.3,498.1 832.5,522.6 839.1,540.0C843.8,552.4 845.1,571.7 842.5,589.6C834.5,643.5 770.0,680.1 699.9,670.5ZM392.2,621.6C390.4,621.0 386.0,618.2 382.5,615.5C369.2,605.1 369.0,604.1 368.6,550.7C368.2,498.1 370.5,502.0 339.8,501.7C319.9,501.5 318.4,501.0 307.7,490.8C301.0,484.4 299.8,480.7 299.6,466.4C299.5,454.6 299.4,454.8 310.6,446.5C322.6,437.6 322.4,437.6 341.5,437.0C368.9,436.2 368.7,436.4 368.3,402.6C368.0,370.1 369.5,371.8 340.9,371.0C318.6,370.4 319.8,370.8 307.2,359.3C300.8,353.5 300.8,353.5 300.0,346.1C297.0,318.6 308.9,307.0 341.0,306.0C367.0,305.1 368.7,303.7 368.2,282.7C367.5,251.0 378.7,235.8 403.0,235.6C420.8,235.4 432.9,244.9 437.5,262.7C440.2,273.0 439.7,589.6 437.0,597.5C430.2,617.3 410.1,628.1 392.2,621.6ZM741.3,612.4C761.9,607.7 779.3,585.4 776.0,568.0C771.2,542.8 735.4,523.8 709.0,532.5C643.1,554.2 672.9,627.9 741.3,612.4ZM154.6,530.0C111.3,525.0 72.9,498.4 59.3,464.0C57.4,459.3 54.8,453.0 53.5,450.0C46.0,432.6 45.2,386.0 52.0,366.5C72.0,310.0 116.8,278.0 175.8,278.0C197.1,278.0 224.3,285.1 238.5,294.2C242.3,296.7 247.0,299.5 248.9,300.5C259.3,305.8 282.6,333.4 287.8,346.5C289.1,349.8 291.2,355.0 292.5,358.0C306.5,390.2 302.3,445.7 284.0,471.4C282.4,473.7 279.0,478.4 276.4,482.0C270.7,490.0 261.0,500.1 255.0,504.3C252.5,506.0 248.8,508.8 246.7,510.6C244.5,512.4 239.1,515.3 234.7,517.1C230.2,518.8 225.2,521.1 223.5,522.0C212.0,528.6 177.6,532.6 154.6,530.0ZM569.0,482.5C532.7,476.8 512.7,462.7 495.3,430.6C483.9,409.6 491.2,368.8 510.2,347.2C520.7,335.2 532.6,327.9 549.7,323.0C558.4,320.5 563.1,317.0 561.4,314.3C559.1,310.5 553.7,309.8 526.5,309.6C501.9,309.5 500.3,309.4 496.4,307.3C476.2,296.5 472.1,275.4 487.3,260.5C495.7,252.3 497.3,251.9 523.5,251.3C553.1,250.6 552.8,250.8 554.0,232.9C555.7,208.2 575.6,193.8 598.2,201.1C612.7,205.7 620.0,216.4 620.9,234.2C621.8,250.7 621.2,250.4 649.3,251.1C674.8,251.7 678.0,252.4 685.1,258.7C699.0,271.3 698.6,290.6 684.1,302.8C675.4,310.1 674.3,310.4 651.3,309.6C611.8,308.3 599.7,316.1 629.7,323.7C678.0,335.8 701.1,393.4 675.7,438.4C656.8,472.1 614.4,489.6 569.0,482.5ZM193.0,466.1C216.0,458.8 235.4,428.3 233.7,402.0C231.9,373.3 217.2,353.1 191.7,344.1C152.9,330.5 115.6,360.6 115.6,405.5C115.6,432.0 126.7,451.7 148.2,463.5C156.2,467.9 182.6,469.4 193.0,466.1ZM603.3,430.1C609.0,427.3 620.4,415.4 622.1,410.3C633.5,377.7 588.1,352.3 563.4,377.4C537.7,403.6 570.0,446.2 603.3,430.1Z';
  var LOGO_MINT = 'M1227.9,620.1C1217.7,616.1 1209.6,608.6 1205.1,599.0C1200.7,589.7 1201.1,321.4 1205.4,312.5C1219.0,285.0 1254.9,283.8 1269.3,310.5C1272.2,315.9 1273.3,587.9 1270.5,597.7C1265.9,613.4 1242.5,625.8 1227.9,620.1ZM1606.7,620.6C1601.6,618.7 1588.3,608.6 1585.9,604.7C1580.9,596.5 1580.8,595.6 1581.0,533.8C1581.2,459.1 1585.3,466.5 1543.5,466.5C1512.4,466.5 1511.2,466.2 1502.5,456.9C1491.6,445.2 1489.1,433.3 1495.5,422.8C1507.0,403.9 1512.9,401.4 1546.0,401.8C1583.0,402.2 1581.1,404.5 1580.9,361.0C1580.8,336.8 1581.1,329.3 1582.3,324.5C1583.2,321.2 1584.1,316.5 1584.5,314.0C1585.6,307.0 1587.4,304.5 1595.6,298.4C1611.2,286.9 1618.3,286.7 1633.7,297.6C1653.1,311.4 1652.1,302.2 1651.8,456.9C1651.5,612.0 1652.8,600.0 1633.5,614.5C1622.7,622.6 1616.4,624.0 1606.7,620.6ZM1017.2,609.0C1001.6,607.7 993.9,606.3 987.9,603.6C984.9,602.3 979.1,600.5 974.9,599.6C960.4,596.3 938.0,574.5 936.4,562.2C936.0,559.1 934.8,553.6 933.6,550.0C930.8,541.3 929.7,341.5 932.4,331.0C935.6,318.6 942.4,310.5 955.8,303.0C961.0,300.1 974.1,301.0 978.8,304.5C999.6,320.0 998.4,316.5 999.0,362.0C999.7,411.8 995.4,407.5 1044.5,407.5C1084.4,407.5 1085.3,407.3 1089.4,399.4C1092.4,393.8 1093.0,370.6 1090.5,357.8C1087.5,342.4 1089.5,322.5 1094.8,316.7C1109.9,299.7 1123.5,297.5 1139.1,309.2C1149.0,316.7 1149.7,317.8 1152.0,328.2C1153.0,332.8 1154.5,338.4 1155.4,340.7C1160.2,354.1 1160.6,538.2 1155.8,548.2C1154.3,551.3 1152.5,556.9 1151.8,560.6C1151.2,564.3 1149.7,568.6 1148.5,570.1C1144.1,576.2 1134.9,587.0 1134.2,587.0C1133.7,587.0 1130.5,589.5 1127.0,592.5C1121.8,596.9 1119.4,598.2 1115.0,599.0C1112.0,599.6 1105.0,601.6 1099.5,603.6C1084.3,608.8 1045.5,611.4 1017.2,609.0ZM1318.9,608.7C1316.9,607.9 1312.8,605.2 1309.7,602.6C1291.3,586.6 1294.7,574.0 1326.4,542.0C1342.6,525.6 1350.9,515.0 1356.8,503.4C1358.4,500.2 1360.8,496.6 1362.0,495.5C1365.1,492.7 1367.6,487.3 1369.4,479.8C1370.2,476.3 1371.8,470.9 1373.0,468.0C1379.4,451.7 1380.0,444.6 1380.0,379.3C1380.1,305.1 1378.9,309.8 1400.0,299.0C1418.4,289.6 1430.3,293.0 1443.1,311.4C1445.0,314.0 1447.2,317.2 1448.0,318.3C1449.3,320.1 1449.6,330.3 1450.0,389.9C1450.6,466.6 1450.5,464.4 1457.1,475.2C1458.7,477.8 1461.1,482.8 1462.6,486.2C1464.0,489.7 1466.7,494.6 1468.5,497.2C1470.4,499.7 1472.8,503.8 1474.0,506.2C1476.8,511.7 1491.2,526.5 1496.5,529.2C1498.7,530.3 1502.1,532.5 1504.0,534.0C1505.9,535.5 1510.2,538.4 1513.5,540.3C1525.5,547.4 1535.0,560.3 1535.0,569.5C1535.0,578.4 1526.1,592.0 1516.8,597.2C1509.0,601.5 1488.6,600.3 1481.5,595.0C1479.3,593.4 1474.1,590.3 1470.0,588.1C1455.8,580.8 1435.2,560.3 1428.5,547.0C1421.3,532.7 1410.7,532.6 1403.6,546.8C1396.1,561.7 1366.3,591.3 1351.0,599.0C1348.5,600.2 1343.9,603.1 1340.8,605.2C1334.2,609.8 1325.6,611.2 1318.9,608.7ZM1062.0,550.1C1090.1,545.7 1091.4,543.7 1091.8,504.5C1092.2,462.3 1097.1,466.5 1048.1,466.7C1007.5,466.9 1004.6,467.2 1001.0,471.7C997.7,475.9 997.9,529.7 1001.3,536.0C1009.1,550.8 1028.7,555.4 1062.0,550.1ZM1024.7,262.2C1016.0,256.8 1014.9,245.4 1022.4,237.3C1032.1,226.8 1064.3,209.5 1082.4,205.0C1086.9,203.9 1093.0,201.5 1096.0,199.6C1102.8,195.5 1106.0,194.5 1118.0,192.6C1123.2,191.7 1131.3,189.9 1135.9,188.5C1161.3,180.8 1184.6,179.3 1256.0,180.8C1315.2,182.0 1335.4,180.4 1353.3,173.5C1363.3,169.5 1372.2,173.9 1372.2,182.7C1372.2,187.4 1369.9,189.5 1362.1,192.1C1358.5,193.3 1352.0,195.8 1347.6,197.7C1343.3,199.6 1335.4,202.1 1330.1,203.1C1324.8,204.2 1318.2,205.7 1315.5,206.5C1295.8,212.1 1283.0,213.4 1246.5,213.5C1192.3,213.7 1172.0,215.1 1153.9,220.0C1145.9,222.2 1134.0,225.0 1127.4,226.3C1120.6,227.7 1110.6,230.7 1104.0,233.2C1097.7,235.7 1090.1,238.4 1087.2,239.1C1084.3,239.8 1079.6,241.7 1076.7,243.2C1073.8,244.8 1067.4,248.0 1062.5,250.3C1057.5,252.7 1051.3,256.3 1048.7,258.3C1041.2,264.1 1030.5,265.8 1024.7,262.2ZM1513.4,226.0C1508.0,223.9 1502.9,212.1 1501.6,199.0C1500.5,188.4 1498.9,181.9 1496.0,175.5C1494.5,172.2 1492.5,166.9 1491.6,163.7C1487.5,149.4 1478.2,148.7 1458.9,161.1C1456.3,162.7 1450.3,165.4 1445.4,167.0C1435.0,170.5 1431.9,173.2 1428.0,181.7C1423.2,192.3 1413.1,195.2 1406.7,187.9C1402.4,182.9 1395.4,171.3 1393.5,166.0C1392.7,163.6 1389.7,159.3 1387.0,156.4C1375.2,143.9 1386.0,133.0 1403.3,139.9C1408.7,142.0 1414.9,141.3 1421.4,137.6C1424.8,135.8 1429.6,133.5 1432.2,132.5C1434.8,131.6 1439.3,128.7 1442.2,126.2C1445.1,123.7 1449.1,121.0 1451.0,120.2C1461.2,116.0 1461.8,105.4 1452.2,97.9C1430.8,81.2 1412.7,59.7 1414.9,53.8C1418.2,45.0 1443.9,46.1 1459.6,55.5C1462.6,57.3 1468.3,59.6 1472.3,60.5C1476.2,61.5 1483.0,64.1 1487.4,66.2C1510.8,77.9 1524.9,78.1 1541.0,66.9C1544.0,64.8 1549.2,62.1 1552.5,60.9C1555.8,59.7 1561.4,57.0 1565.0,54.9C1588.5,41.1 1617.8,55.7 1603.7,74.1C1600.2,78.8 1583.9,92.0 1577.8,95.1C1575.7,96.1 1571.6,99.0 1568.6,101.4C1565.6,103.9 1560.8,107.1 1557.9,108.5C1546.1,114.5 1539.9,123.8 1541.8,132.9C1543.7,142.2 1543.3,146.2 1539.7,153.8C1536.4,160.6 1536.3,161.2 1535.6,178.1C1534.0,217.8 1527.5,231.7 1513.4,226.0Z';
  function Logo(p) {
    var height = p.height || 28;
    return h('svg', { viewBox: '0 0 1692 720', height: height, width: Math.round(height * 1692 / 720), role: 'img', 'aria-label': '여행비서', className: cx('ts-logo', p.className) },
      h('path', { fill: '#143253', fillRule: 'evenodd', d: LOGO_NAVY }),
      h('path', { fill: '#21aea7', fillRule: 'evenodd', d: LOGO_MINT }));
  }

  /* ---------- 캐릭터 ---------- */
  function Character(p) {
    var size = p.size || 164;
    var w = Math.round(size * 300 / 369);
    return h('div', { className: cx('char', p.className) },
      h('img', { src: p.src, alt: '', width: w, height: size }),
      h('div', { className: 'ground', style: { width: Math.round(w * 0.85) } }));
  }

  /* ---------- 버튼 ---------- */
  function Button(p) {
    var variant = p.variant || 'primary';
    var rest = Object.assign({}, p);
    ['variant', 'size', 'full', 'loading', 'pressed', 'children', 'className', 'icon'].forEach(function (k) { delete rest[k]; });
    if (variant === 'text' || variant === 'text-danger') {
      return h('button', Object.assign({ type: 'button' }, rest, { className: cx('btn-text', variant === 'text-danger' && 'danger', p.className) }), p.icon ? h(Icon, { name: p.icon, size: 16 }) : null, p.children);
    }
    return h('button', Object.assign({ type: 'button' }, rest, {
      className: cx('btn', 'btn-' + variant, p.size === 'sm' && 'btn-sm', p.full && 'btn-full', p.pressed && 'pressed', p.className),
      'aria-busy': p.loading ? 'true' : undefined
    }), p.loading ? h('span', { className: 'spin', 'aria-hidden': 'true' }) : (p.icon ? h(Icon, { name: p.icon, size: 18 }) : null), p.children);
  }

  /* ---------- 배지·칩 ---------- */
  var BADGE = { day: 'badge-day', today: 'badge-today', past: 'badge-past', late: 'badge-past', done: 'badge-done', live: 'badge-live', ended: 'badge-end' };
  function Badge(p) { return h('span', { className: cx('badge', BADGE[p.tone || 'day']) }, p.children); }
  function Chip(p) { return h('span', { className: cx('chip', (p.tone === 'past' || p.tone === 'late') ? 'chip-warn' : 'chip-teal') }, p.children); }

  /* ---------- 세그먼트 ---------- */
  function Segment(p) {
    var options = p.options || [];
    return h('div', { className: 'seg', role: 'tablist', 'aria-label': p.label },
      options.map(function (o) {
        var on = o.value === p.value;
        return h('button', { key: o.value, type: 'button', role: 'tab', 'aria-selected': on, className: on ? 'on' : '', onClick: function () { p.onChange && p.onChange(o.value); } },
          o.label, o.count != null ? h('span', { className: 'seg-n' }, o.count) : null);
      }));
  }

  /* ---------- 토글·시각 선택 ---------- */
  function Toggle(p) {
    return h('button', { type: 'button', role: 'switch', 'aria-checked': !!p.checked, 'aria-label': p.label, disabled: p.disabled, className: cx('tgl', p.checked && 'on'), onClick: function () { p.onChange && p.onChange(!p.checked); } });
  }
  function hourLabel(hh) { return (hh < 12 ? '오전 ' : '오후 ') + (hh % 12 === 0 ? 12 : hh % 12) + '시'; }
  function TimeSelect(p) {
    var hours = []; for (var i = 0; i < 24; i++) hours.push(i);
    return h('label', { className: cx('sel-box', p.disabled && 'dis') },
      h('span', { className: 'sr' }, p.label || '알림 시각'),
      h('select', { value: p.value == null ? 9 : p.value, disabled: p.disabled, onChange: function (e) { p.onChange && p.onChange(Number(e.target.value)); } },
        hours.map(function (hh) { return h('option', { key: hh, value: hh }, hourLabel(hh)); })),
      h(Icon, { name: 'chevronDown', size: 16 }));
  }

  /* ---------- 입력 ---------- */
  function Input(p) {
    var state = p.state || 'default';
    var id = p.id || ('in-' + (p.label || '').replace(/\s/g, ''));
    return h('div', { className: 'field' },
      p.label ? h('label', { className: 'lab', htmlFor: id }, p.label) : null,
      h('div', { className: cx('inp', state === 'focus' && 'focus', state === 'error' && 'err', state === 'disabled' && 'dis') },
        h('input', { id: id, type: p.type, min: p.min, max: p.max, value: p.value == null ? '' : p.value, readOnly: !p.onChange, disabled: state === 'disabled', placeholder: p.placeholder, 'aria-invalid': state === 'error' ? 'true' : undefined, onChange: p.onChange && function (e) { p.onChange(e.target.value); }, onClick: p.onClick }),
        p.aux ? h('span', { className: 'aux' }, p.aux) : null,
        p.icon ? h(Icon, { name: p.icon, size: 18 }) : null),
      p.message ? h('div', { className: state === 'error' ? 'err-t' : 'help-t' }, p.message) : null);
  }

  /* ---------- 선택 ---------- */
  var COUNTRIES = ['일본', '중국', '베트남', '미국', '인도네시아'];
  function CountryChoice(p) {
    return h('div', { className: 'field' },
      h('div', { className: 'lab' }, p.label || '어디로 가세요?'),
      h('div', { className: 'ctry', role: 'radiogroup', 'aria-label': '국가' },
        COUNTRIES.map(function (c) {
          var on = c === p.value;
          return h('button', { key: c, type: 'button', role: 'radio', 'aria-checked': on, className: cx('ctry-o', on && 'on'), onClick: function () { p.onChange && p.onChange(c); } },
            c, h('span', { className: 'mark' }, on ? h(CheckMark, { size: 14 }) : null));
        })),
      p.value === '인도네시아' ? h('label', { className: 'sub-check' },
        h('input', { type: 'checkbox', className: 'sr', checked: !!p.bali, onChange: function (e) { p.onBaliChange && p.onBaliChange(e.target.checked); } }),
        h('span', { className: cx('cb', p.bali && 'on') }, p.bali ? h(CheckMark) : null), '발리에도 가요') : null);
  }
  function OptionChips(p) {
    var multiple = !!p.multiple;
    var value = p.value || (multiple ? [] : null);
    return h('div', { className: 'field' },
      h('div', { className: 'lab' }, p.label, p.hint ? h('span', { className: 'lab-hint' }, p.hint) : null),
      h('div', { className: 'opts', role: multiple ? 'group' : 'radiogroup', 'aria-label': p.label },
        (p.options || []).map(function (o) {
          var on = multiple ? value.indexOf(o) >= 0 : value === o;
          return h('button', { key: o, type: 'button', role: multiple ? 'checkbox' : 'radio', 'aria-checked': on, className: cx('opt', on && 'on'), onClick: function () { p.onChange && p.onChange(o); } },
            multiple && on ? h(Icon, { name: 'check', size: 14, strokeWidth: 3 }) : null, o);
        })));
  }

  /* ---------- 항목 ---------- */
  function ChecklistItem(p) {
    var status = p.status || 'upcoming';
    if (status === 'late') status = 'past';
    var date = p.date || p.due;
    var mode = p.mode || 'normal';
    var done = status === 'done';
    var box;
    if (mode === 'preview') {
      box = null;
    } else if (mode === 'select') {
      box = h('span', { className: cx('selm', p.selected && 'on'), role: 'checkbox', 'aria-checked': !!p.selected, 'aria-label': p.title + ' 선택' }, p.selected ? h(CheckMark, { size: 14 }) : null);
    } else {
      box = h('button', { type: 'button', className: 'cb-hit', role: 'checkbox', 'aria-checked': done, 'aria-disabled': mode === 'readonly' ? 'true' : undefined, 'aria-label': p.title + ' 완료', onClick: function (e) { e.stopPropagation(); if (mode !== 'readonly' && p.onToggle) p.onToggle(); } },
        h('span', { className: cx('cb', done && 'on', mode === 'readonly' && 'ro') }, done ? h(CheckMark) : null));
    }
    var end = [];
    if (status === 'today') end.push(h(Badge, { key: 'b', tone: 'today' }, '오늘 할 일'));
    if (status === 'past') end.push(h(Badge, { key: 'b', tone: 'past' }, '이전 할 일'));
    if (done) end.push(h(Badge, { key: 'b', tone: 'done' }, '완료'));
    if (status === 'past' && date) end.push(h('span', { key: 'd', className: 'due' }, date));
    return h('div', { className: cx('item', done && 'done', mode === 'select' && p.selected && 'sel', mode === 'readonly' && 'ro', mode === 'preview' && 'item-pv'), onClick: mode === 'preview' ? undefined : (mode === 'select' ? p.onSelect : p.onOpen) },
      box,
      h('div', { className: 'item-body' }, h('div', { className: 'item-title' }, p.title, p.custom ? h('span', { className: 'tag-custom' }, '직접 추가') : null), p.why ? h('div', { className: 'why' }, mode === 'preview' ? h(Sentences, { text: p.why }) : p.why) : null),
      h('div', { className: 'item-end' }, end));
  }
  function DateGroup(p) {
    var open = p.open !== false;
    return h('div', { className: 'tg-wrap' },
      h('button', { type: 'button', className: cx('tg', 'tg-btn', p.past && 'past'), 'aria-expanded': open, onClick: p.onToggle },
        h('span', { className: 'tg-l' },
          h('span', { className: 'tg-d' }, p.date),
          p.today ? h(Badge, { tone: 'today' }, '오늘') : null,
          p.dday ? h('span', { className: 'tg-date' }, '출발 ' + p.dday) : null),
        h('span', { className: 'tg-r' }, h('span', { className: 'tg-n' }, p.done + '/' + p.total + ' 완료'), h('span', { className: 'tg-ch' }, h(Icon, { name: open ? 'chevronUp' : 'chevronDown', size: 18, strokeWidth: 2.4 })))),
      open && p.children ? h('div', { className: 'stack-8' }, p.children) : null);
  }
  function Progress(p) {
    var pct = p.total ? Math.round(p.done / p.total * 100) : 0;
    return h('div', null,
      h('div', { className: 'bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: { width: pct + '%' } })),
      h('div', { className: 'prog-txt' }, h('b', null, pct + '%'), h('span', null, p.done + '/' + p.total + ' 완료')));
  }

  /* ---------- 여행 ---------- */
  function TripCard(p) {
    return h('div', { className: 'trip' },
      h('div', { className: 'trip-top' },
        h('div', null, h('div', { className: 'trip-name' }, p.title), h('div', { className: 'trip-sub' }, p.dates + (p.companion ? ' · ' + p.companion : ''))),
        h(Badge, { tone: 'day' }, p.dday)),
      h(Progress, { done: p.done, total: p.total }),
      h('div', { className: 'trip-foot' },
        h('div', { className: 'chips' },
          p.today ? h(Chip, null, '오늘 할 일 ' + p.today + '개') : null,
          (p.past || p.late) ? h(Chip, { tone: 'past' }, '이전 할 일 ' + (p.past || p.late) + '개') : null),
        h('button', { type: 'button', className: 'link-more', onClick: p.onOpen }, '전체 목록', h(Icon, { name: 'chevronRight', size: 16, strokeWidth: 2.4 }))),
      p.children ? h('div', { className: 'stack-8' }, p.children) : (p.next ? h('div', { className: 'trip-empty' }, '오늘은 챙길 게 없어요.', h('br'), '다음 할 일은 ' + p.next + '이에요.') : h('div', { className: 'trip-empty' }, '준비할 것을 모두 챙겼어요.')));
  }
  function TripRow(p) {
    var ended = p.status === 'ended';
    if (p.editing) {
      return h('div', { className: cx('trip-row', 'editing', ended && 'ended') },
        h('div', { className: 'trip-row-b' }, h('div', { className: 'trip-name' }, p.title), h('div', { className: 'trip-sub' }, p.sub)),
        h(Badge, { tone: ended ? 'ended' : 'live' }, ended ? '지난 여행' : '진행 중'),
        h(Button, { variant: 'text-danger', onClick: p.onDelete, 'aria-label': p.title + ' 삭제' }, '삭제'));
    }
    return h('button', { type: 'button', className: cx('trip-row', ended && 'ended'), onClick: p.onOpen },
      h('div', { className: 'trip-row-b' }, h('div', { className: 'trip-name' }, p.title), h('div', { className: 'trip-sub' }, p.sub)),
      h(Badge, { tone: ended ? 'ended' : 'live' }, ended ? '지난 여행' : '진행 중'));
  }
  function Header(p) {
    return h('div', { className: 'hdr' },
      h('div', { className: 'hdr-top' },
        h(Logo, { height: 28 }),
        h('div', { className: 'hdr-act' },
          h('button', { type: 'button', className: 'icon-btn', 'aria-label': '여행 리스트', onClick: p.onTrips }, h(Icon, { name: 'list', size: 22 })),
          h('button', { type: 'button', className: 'icon-btn', 'aria-label': '알림 설정', onClick: p.onSettings }, h(Icon, { name: 'settings', size: 22 })))),
      h('div', { className: 'hdr-sum' }, h('span', { className: 'nw' }, '진행 중인 여행 ', h('b', null, p.trips + '개')), ' · ', h('span', { className: 'nw' }, '오늘 할 일 ', h('b', null, p.today + '개')), p.past ? ' · ' : null, p.past ? h('span', { className: 'nw' }, '이전 할 일 ', h('b', null, p.past + '개')) : null));
  }

  /* ---------- 알림 ---------- */
  function InAppBanner(p) {
    return h('button', { type: 'button', className: 'banner', onClick: p.onOpen },
      h('span', { className: 'ico' }, h(Icon, { name: 'bell', size: 18 })),
      h('span', { className: 'txt' }, h('b', { className: 'nw' }, p.trip), ' · ', p.count ? h('span', { className: 'nw' }, '오늘 할 일 ' + p.count + '개' + (p.past ? ',' : '가 있어요.')) : null, p.count && p.past ? ' ' : null, p.past ? h('span', { className: 'nw' }, '이전 할 일 ' + p.past + '개가 있어요.') : null),
      h('span', { className: 'banner-go' }, h(Icon, { name: 'chevronRight', size: 16, strokeWidth: 2.4 })));
  }
  function PushNotification(p) {
    var lines = p.lines || [];
    return h('div', { className: 'push' },
      h('span', { className: 'ico' }, h(Icon, { name: 'bell', size: 16 })),
      h('div', { className: 'push-main' },
        h('div', { className: 'push-app' }, h('span', null, '여행비서'), h('span', null, p.time || '오전 9:00')),
        h('div', { className: 'push-t' }, p.title),
        lines.map(function (l, i) { return h('div', { key: i, className: 'push-b' }, l); })));
  }
  function NotificationPrompt(p) {
    var state = p.state || 'off';
    if (state === 'blocked') {
      // iphone: 홈 화면 아이콘으로 연 아이폰이면 아이폰 설정에서 켜는 순서를 보여준다
      return h('div', { className: 'prompt' },
        h('div', { className: 'prompt-h' }, h('span', { className: 'ico ico-danger' }, h(Icon, { name: 'bellOff', size: 18 })),
          h('div', null, h('div', { className: 'prompt-t' }, '알림이 차단돼 있어요'), h('div', { className: 'prompt-d' }, '이 기기에서는 여행비서가 다시 물어볼 수 없어요.', h('br'), p.iphone ? '아이폰 설정에서 직접 켜 주세요.' : '브라우저에서 직접 켜 주세요.'))),
        p.iphone
          ? h('ol', { className: 'steps' },
            h('li', null, '아이폰 ', h('b', null, '설정'), '을 열어요'),
            h('li', null, h('b', null, '알림 → 여행비서'), '를 눌러요'),
            h('li', null, h('b', null, '알림 허용'), '을 켜요'))
          : h('ol', { className: 'steps' },
            h('li', null, '주소창 왼쪽 ', h('b', null, '사이트 정보'), '를 눌러요'),
            h('li', null, h('b', null, '권한 → 알림'), '을 눌러요'),
            h('li', null, h('b', null, '허용'), '으로 바꿔요')));
    }
    if (state === 'unsupported') {
      // 웹 푸시를 받을 수 없는 브라우저(카카오톡 등 앱 안 브라우저). 버튼은 없다
      return h('div', { className: 'prompt' },
        h('div', { className: 'prompt-h' }, h('span', { className: 'ico ico-danger' }, h(Icon, { name: 'bellOff', size: 18 })),
          h('div', null, h('div', { className: 'prompt-t' }, '이 브라우저에서는 알림을 받을 수 없어요'), h('div', { className: 'prompt-d' }, 'Chrome으로 열어 주세요.'))));
    }
    if (state === 'ios') {
      return h('div', { className: 'prompt' },
        h('div', { className: 'prompt-h' }, h('span', { className: 'ico ico-navy' }, h(Icon, { name: 'share', size: 16 })),
          h('div', null, h('div', { className: 'prompt-t' }, '아이폰은 홈 화면 아이콘으로 열어야 알림을 받아요'), h('div', { className: 'prompt-d' }, '홈 화면에 추가한 여행비서 아이콘으로 열면 알림을 켤 수 있어요.'))),
        h(Button, { variant: 'secondary', full: true, onClick: p.onAction }, '추가하는 방법 보기'));
    }
    return h('div', { className: 'prompt' },
      h('div', { className: 'prompt-h' }, h('span', { className: 'ico' }, h(Icon, { name: 'bell', size: 18 })),
        h('div', null, h('div', { className: 'prompt-t' }, '챙길 날에 알려드릴까요?'), h('div', { className: 'prompt-d' }, '권장 날짜 ' + (p.time || '오전 9시') + '에 알려드려요.', h('br'), '못 끝낸 일은 다음에 다시 알려드려요.'))),
      h(Button, { full: true, onClick: p.onAction }, '알림 켜기'));
  }
  function AlertSettingRow(p) {
    if (p.kind === 'permission') {
      var ok = p.permission === 'granted';
      return h('div', { className: 'set-row' },
        h('div', null, h('div', { className: 'set-t' }, '이 기기의 알림'), h('div', { className: 'set-d' }, ok ? '브라우저에서 알림을 허용했어요' : '브라우저에서 알림이 차단돼 있어요')),
        h('span', { className: cx('perm', ok ? 'ok' : 'no') }, h(Icon, { name: ok ? 'check' : 'bellOff', size: 16, strokeWidth: 2.6 }), ok ? '허용됨' : '차단됨'));
    }
    return h('div', { className: 'set-row' },
      h('div', { className: 'set-b' }, h('div', { className: 'set-t' }, p.trip), h('div', { className: 'set-d' }, p.on ? [h('span', { className: 'nw', key: 'a' }, '오늘 할 일이 있는 날,'), ' ', h('span', { className: 'nw', key: 'b' }, '하루 한 번')] : '알림 꺼짐')),
      h('div', { className: 'set-c' },
        h(TimeSelect, { value: p.hour, disabled: !p.on || p.locked, label: p.trip + ' 알림 시각', onChange: p.onHour }),
        h(Toggle, { checked: p.on, disabled: p.locked, label: p.trip + ' 알림', onChange: p.onToggle })));
  }

  /* ---------- 확인·안내 ---------- */
  function Dialog(p) {
    var box = h('div', { className: 'dlg', role: 'dialog', 'aria-modal': 'true' },
      h('p', null, p.message, p.detail ? h('small', null, p.detail) : null),
      h('div', { className: 'btns' },
        p.cancelLabel ? h(Button, { variant: 'secondary', onClick: p.onCancel }, p.cancelLabel) : null,
        h(Button, { variant: p.danger ? 'danger' : 'primary', onClick: p.onConfirm }, p.confirmLabel || '확인')));
    return h('div', { className: cx('scrim', p.inline ? 'scrim-inline' : 'scrim-fixed') }, box);
  }
  function Notice(p) {
    if (p.tone === 'privacy') return h('p', { className: 'privacy' }, '서비스 개선을 위해 이용 기록을 익명으로 분석해요.', h('br'), '(이름·연락처 같은 개인정보는 받지 않아요.)');
    if (p.tone === 'error') return h('div', { className: 'notice-error', role: 'alert' }, h('b', null, p.title || '저장하지 못했어요.'), h('br'), p.children || '다시 시도해 주세요.');
    return h('div', { className: 'notice-warn' }, h('b', null, p.title), p.children ? h('br') : null, p.children);
  }
  function EmptyState(p) {
    return h('div', { className: 'empty' }, h('div', { className: 'empty-t' }, p.title), p.text ? h('div', { className: 'empty-d' }, p.text) : null, p.children ? h('div', { className: 'empty-a' }, p.children) : null);
  }
  function HomeScreenGuide(p) {
    return h('div', { className: 'guide' },
      h('div', { className: 'guide-t' }, '홈 화면에 추가해 주세요'),
      h('p', { className: 'help-t' }, '아이폰은 홈 화면에 추가한 여행비서 아이콘으로 열어야 알림을 받을 수 있어요.'),
      h('ol', { className: 'steps' },
        h('li', null, '브라우저의 ', h('b', null, '공유'), ' 버튼 ', h(Icon, { name: 'share', size: 14 }), '을 눌러요'),
        h('li', null, h('b', null, '홈 화면에 추가'), '를 눌러요'),
        h('li', null, '홈 화면에 생긴 ', h('b', null, '여행비서 아이콘'), '으로 다시 열어요')),
      h(Button, { variant: 'text', onClick: p.onSkip || p.onDone }, '알림 없이 웹에서 계속하기'));
  }

  window.TravelSecretary = Object.assign(window.TravelSecretary || {}, {
    Logo: Logo, Character: Character, Button: Button, Badge: Badge, Chip: Chip, Segment: Segment, Toggle: Toggle,
    Input: Input, TimeSelect: TimeSelect, CountryChoice: CountryChoice, OptionChips: OptionChips,
    ChecklistItem: ChecklistItem, DateGroup: DateGroup, Progress: Progress,
    TripCard: TripCard, TripRow: TripRow, Header: Header,
    InAppBanner: InAppBanner, PushNotification: PushNotification, NotificationPrompt: NotificationPrompt, AlertSettingRow: AlertSettingRow,
    Dialog: Dialog, Notice: Notice, EmptyState: EmptyState, HomeScreenGuide: HomeScreenGuide, Icon: Icon
  });
})();
