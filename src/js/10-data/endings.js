/* 结局表 */
/* ---------- 结局 ---------- */
const ENDINGS = {
  starve:  { n: '饿死',       sub: '岛上有那么多吃的，你只是没来得及。', bonus: 0,  hint: '让饱食归零' },
  thirst:  { n: '渴死',       sub: '海水包围着你，却没有一滴能喝。', bonus: 0,  hint: '让水分归零' },
  cold:    { n: '失温而死',   sub: '夜里的风把最后一点体温也带走了。', bonus: 0,  hint: '体温过低' },
  heat:    { n: '中暑而死',   sub: '烈日下，你没能找到一片阴凉。', bonus: 0,  hint: '体温过高' },
  sick:    { n: '病死',       sub: '一场没能熬过去的病。', bonus: 0,  hint: '生病未治愈' },
  insane:  { n: '精神崩塌',   sub: '黑暗和孤独，比饥饿更早把你吞没。', bonus: 0,  hint: '精神归零' },
  poison:  { n: '蛇毒发作',   sub: '花斑蛇的毒顺着血走到了心里，你没能撑到天亮。', bonus: 0, hint: '被蛇咬伤后没及时嚼清热草' },
  beast:   { n: '死于野兽',   sub: '黑夜里的獠牙，比你想的还要快。没火的夜，野兽真的会来。', bonus: 0, hint: '夜里不生火堆，或在没火的庇护所里硬睡' },
  raider:  { n: '死于野人',   sub: '他们曾经也是落难的人。黄昏的骨哨声里，你没能撑过这一波。', bonus: 0, hint: '被每 6 天来袭的野人击倒' },
  meteor:  { n: '陨石直击',   sub: '你听见了天边的呼啸，却没来得及跑开。来自星空的怒火，把一切抹成了焦土。', bonus: 0, hint: '陨石落地时站在冲击波 3.2 格内且生命归零' },
  feral:   { n: '沦为野人',   sub: '你活了下来，却忘了自己是谁。野性吞没了最后一点人性——从此岛上多了一个只会嘶吼的野人。', bonus: 0, hint: '野性值达到 100（生食、生水、受伤、低精神都会推高野性）' },
  rescued: { n: '获救 · 回家', sub: '直升机的轰鸣穿过海风——你点燃的那堆火，他们看见了。', bonus: 15, hint: '救援日当天在火堆旁' },
  missed:  { n: '错过救援',   sub: '飞机在岛上盘旋了一圈，然后飞走了。他们没看见你。', bonus: 3,  hint: '救援日当天附近没有燃烧的营火' },
  islander:{ n: '岛之主人',   sub: '一年又一年，你已经不需要救援，也不再计算日子。', bonus: 25, hint: '无限模式存活 60 天' },
};
const ENDING_ORDER = ['rescued', 'missed', 'islander', 'starve', 'thirst', 'cold', 'heat', 'sick', 'insane', 'poison', 'beast', 'raider', 'meteor', 'feral'];
