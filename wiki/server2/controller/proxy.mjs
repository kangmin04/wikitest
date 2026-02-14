import axios, { Axios } from 'axios';
import {load} from 'cheerio'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
let trackScript = '';

export const proxyWiki =  async (req,res) => {
    if(trackScript === ''){
        console.log('tracking script 실행')
        const trackScriptPath = join('/home/user/wikitest/wiki', 'views', 'track.js');
        try{
          trackScript = readFileSync(trackScriptPath , 'utf-8'); 
          console.log('script read! ')
        }catch(err){
          console.log(err); 
        }
    }    
  
   
    try{
        const code = req.params.code ;
        const response = await axios.get('https://www.wikipedia.org/' , {
            headers: {
                'User-Agent' : 'Mozilla/5.0'
            }
        }) 

        let html = response.data ; 
        const $ = load(html); 
        
        $('a').each((_i , elem) => {
        const href = $(elem).attr('href'); 
        if(href){   
                $(elem).attr('href' , `/proxy/${code}&page=${href}`)
                // console.log($(test).attr().href)
            }
        })

        html = $.html()
        /*replace는 return을 함... 이걸 반환했어야함./  */
        const modifiedScript =  trackScript.replace('SESSION_CODE_PLACEHOLDER', code) 
        html = html.replace('</body>', modifiedScript + '</body>');

        res.send(html); 
    }catch(err){
        console.error(err); 
        res.status(500).send('ERROR'); 
    }
}