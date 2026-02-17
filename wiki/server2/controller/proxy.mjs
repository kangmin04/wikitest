import axios, { Axios } from 'axios';
import {load} from 'cheerio'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'


let trackScript = '';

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
        const response = await axios.get('https://www.wikipedia.org/' , {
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
                $(elem).attr('href' , `/proxy/${code}&page=${href}`)
                // console.log($(test).attr().href)
            }
        })
        const baseurl = 'https://www.wikipedia.org';

        /* 1. MAKE IMAGE URL INTO ABSOLUTE PATH */
        $('img').each((_i , elem) => {
            const src = $(elem).attr('src'); 
            if(src){
                const absoluteSrc = new URL(src,baseurl).href;
                $(elem).attr('src' , absoluteSrc)
                // console.log(absoluteSrc)  /* https://www.wikipedia.org/portal/wikipedia.org/assets/img/Wikipedia-logo-v2.png */
            }

            // const srcset = $(elem).attr('srcset')
            // if (srcset) {
            //     const newSrcset = srcset
            //         .split(',') // 쉼표로 구분된 목록을 분리 (예: "img-1x.png 1x, img-2x.png 2x")
            //         .map(part => {
            //             const [url, descriptor] = part.trim().split(/\s+/);
            //             if (url) {
            //                 const absoluteUrl = new URL(url, baseurl).href;
            //                 return `${absoluteUrl} ${descriptor || ''}`; // 절대 URL과 설명자(e.g., '2x')를 다시 조합
            //             }
            //             return part;
            //         })
            //         .join(', '); // 다시 쉼표로 합칩니다.
            //         $(elem).attr('srcset', newSrcset);
            // }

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
            // 중요: 데이터 URI (url('data:...'))는 이미지 데이터이므로 제외합니다.
            const modifiedCss = cssText.replace(/url\((?!['"]?data:)(.*?)\)/g, (match, url) => {
                // url() 괄호 안의 값에서 따옴표(' 또는 ")를 제거합니다.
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
} //try
