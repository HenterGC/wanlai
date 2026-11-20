// Historic mainland reports. The scene only selects a topic; it is not a forecast service.
export const tvPrograms={
 general:{path:'audio/tv-culture.mp3',segments:[[0,8.60],[8.60,10.55]]},
 rain:{path:'audio/tv-rain.mp3',segments:[[0,9.41],[9.41,3.95]]},
 storm:{path:'audio/tv-storm.mp3',segments:[[0,8.41],[8.41,8.65]]},
 snow:{path:'audio/tv-weather-report.mp3',segments:[[0,8.93],[8.93,2.68],[11.61,7.32],[18.93,3.65]]},
};
export function programForWeather(weather,episode){
 if(episode%2===1)return tvPrograms.general;
 if(weather==='snow'||weather==='heavySnow')return tvPrograms.snow;
 if(weather==='storm')return tvPrograms.storm;
 if(['drizzle','rain','sunshower','sleet'].includes(weather))return tvPrograms.rain;
 return tvPrograms.general;
}
