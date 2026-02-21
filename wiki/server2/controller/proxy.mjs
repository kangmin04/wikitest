import axios from 'axios';
import {load} from 'cheerio'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'


let trackScript = '';
const baseurl = 'https://www.wikipedia.org';

export const proxyWiki =  async (req,res) => {
    if(trackScript === ''){
        console.log('tracking script 실행')
        const trackScriptPath = join('/home/user/wikitest/wiki', 'views', 'track-longpoll.js');
        try{
          trackScript = readFileSync(trackScriptPath , 'utf-8'); 
          console.log('script read! ')
        }catch(err){
          console.log(err); 
        }
    }    
   
    try{
        const code = req.params.code ;
        const response = await axios.get(baseurl , {
            headers: {
                'User-Agent' : 'Mozilla/5.0'
            } ,  
            //responseType: 'blob' 
        }) 
        // const imageUrl = URL.createObjectURL(response.data);
        // // Use the imageUrl for your <img> src attribute
        // // document.getElementById('myImage').src = imageUrl;
        // console.log('image URL  :' , imageUrl)
        let html = response.data ;
        const $ = load(html); 
        
        $('a').each((_i , elem) => {
        const href = $(elem).attr('href'); 
        if(href){   
                $(elem).attr('href' , `/proxy/${code}/wiki/${href}}`)
                // console.log($(test).attr().href)
            }
        })
        

        /* 1. MAKE IMAGE URL INTO ABSOLUTE PATH */
        $('img').each((_i , elem) => {
            const src = $(elem).attr('src'); 
            if(src){
                const absoluteSrc = new URL(src,baseurl).href;
                $(elem).attr('src' , absoluteSrc)
                // console.log(absoluteSrc)  /* https://www.wikipedia.org/portal/wikipedia.org/assets/img/Wikipedia-logo-v2.png */
            }

        })


        $('link[rel="stylesheet"]').each((_i, elem) => {
            const href = $(elem).attr('href');
            if (href) {
                const absoluteHref = new URL(href, baseurl).href;
                $(elem).attr('href', absoluteHref);
            }
        });
        
    /* 2. GET BACKGROUND IMAGEURL IN STYLES CSS */   
    $('style').each((_i, elem) => {
        const styleElement = $(elem);
        
        let cssText = styleElement.html();

        if (cssText) {
            const modifiedCss = cssText.replace(/url\((?!['"]?data:)(.*?)\)/g, (match, url) => {
                //' , " 제거
                const cleanedUrl = url.replace(/['"]/g, '');
                
                try {
                    const absoluteUrl = new URL(cleanedUrl, baseurl).href;
                    // 다시 url() 형태로 감싸서 반환합니다.
                    return `url('${absoluteUrl}')`;
                } catch (e) {
                    return match; // 변환 실패 시 원본 유지
                }
            });
            
            // 원본 <style> 태그의 내용을 수정된 CSS 텍스트로 교체합니다.
            styleElement.html(modifiedCss);
        }
        });

    
        html = $.html()

        /*replace는 return을 함... 이걸 반환했어야함./  */
        const modifiedScript =  trackScript.replace('SESSION_CODE_PLACEHOLDER', code) 
        html = html.replace('</body>','<script>' +modifiedScript.toString() + '</script>' +'</body>');
        res.send(html); 
    }catch(err){
        console.error(err); 
        res.status(500).send('ERROR'); 
    }
} 


export const proxySearch = async (req,res) => {
    const {code , title} = req.params;
    //실제 axios를 통한 위키피디아 페이지 크롤링
    try{
        const response = await axios.get(`${baseurl}/wiki/${title}` , {
            headers: {
                'User-Agent' : 'Mozilla/5.0'
            } ,  
        })
        let html = response.data ;
        const $ = load(html); 
        
        $('a').each((_i , elem) => {
        const href = $(elem).attr('href'); 
        if(href){   
                $(elem).attr('href' , `/proxy/${code}/wiki/${href}}`)
            }
        })

        /* 1. MAKE IMAGE URL INTO ABSOLUTE PATH */
        $('img').each((_i , elem) => {
            const src = $(elem).attr('src'); 
            if(src){
                const absoluteSrc = new URL(src,baseurl).href;
                $(elem).attr('src' , absoluteSrc)
                /* https://www.wikipedia.org/portal/wikipedia.org/assets/img/Wikipedia-logo-v2.png */
            }

        })
        /* CSS 추가 */
        $('link[rel="stylesheet"]').each((_i, elem) => {
            const href = $(elem).attr('href');
            if (href) {
                const absoluteHref = new URL(href, baseurl).href;
                $(elem).attr('href', absoluteHref);
            }
        });

        res.send($.html())
    }catch(err){
        console.log(err); 
        res.status(500).send('searchPage Rendering Error'); 
    }


    
}