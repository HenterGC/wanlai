const profile=(name,group,shade,tint,wind,precipitation={})=>({
 name,group,shade,tint,wind,rain:0,snow:0,fog:0,...precipitation,
});
export const weatherProfiles={
 clear:profile('晴天','天空',1,0xffffff,.15),
 cloudy:profile('多云','天空',.84,0xd4e0ec,.24),
 overcast:profile('阴天','天空',.63,0xb9cad8,.29,{fog:.13}),
 windy:profile('大风','天空',.88,0xc5d4dd,1.33),
 drizzle:profile('毛毛雨','降雨',.77,0x9cbbcf,.18,{rain:.37,fog:.13}),
 rain:profile('小雨','降雨',.72,0x9ab3ca,.35,{rain:.84,fog:.07}),
 sunshower:profile('太阳雨','降雨',.94,0xffe5b4,.42,{rain:.68,fog:.035}),
 storm:profile('雷阵雨','降雨',.47,0x7696bf,1.15,{rain:1.55,fog:.18}),
 mist:profile('薄雾','雾与雪',.61,0xbfcbd3,.10,{fog:.67}),
 denseFog:profile('浓雾','雾与雪',.48,0xc2c9cc,.05,{fog:1.25}),
 sleet:profile('雨夹雪','雾与雪',.58,0xafc8dc,.49,{rain:.43,snow:.34,fog:.30}),
 snow:profile('飘雪','雾与雪',.86,0xdcf0fa,.19,{snow:.55,fog:.18}),
 heavySnow:profile('大雪','雾与雪',.64,0xc8dae8,.82,{snow:1,fog:.44}),
};
