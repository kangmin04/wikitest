You are an expert Node.js developer specializing in building production-ready web applications for magic tricks. Create a complete, production-level implementation of the “WikiTest” magic trick app using Node.js. The app should replicate the WikiTest effect: A spectator visits a custom site on their phone, gets a unique session code (disguised as a “wiki page count”), then interacts with a proxied Wikipedia page (Korean version: https://ko.wikipedia.org) as if it’s the real site. They search for a term, view the article, and think of a word. The performer (magician) enters the code in a separate tool and sees the search term, page content, and interactions (e.g., scroll positions) in real-time to “reveal” the thought-of word using mentalism techniques.

Key requirements:

•  Use proxy method: Build an HTTP proxy server that fetches real Wikipedia content, rewrites URLs to stay on the proxy, and injects custom JavaScript to log user data (search term, scroll positions) back to the server without detection.

•  Target: Korean Wikipedia (https://ko.wikipedia.org) for authenticity in Korean-speaking audiences.

•  Architecture: MVC pattern with Express.js for routing/controllers, Sequelize ORM for MySQL database (models), EJS for views.

•  Database: MySQL to store sessions transiently (auto-expire after 1 hour for privacy).

•  Tech stack: Node.js (latest LTS), Express, Sequelize, mysql2, http-proxy-middleware (for proxy), axios (fallback fetching), cheerio (HTML parsing/injection), body-parser, socket.io (for real-time updates in performer’s tool).

•  Features:

	•  Session creation: Generate 7-digit unique code on homepage load.

	•  Proxy: Handle all routes under /proxy, rewrite links/CSS/JS to proxy, inject JS to capture search submits and scrolls.

	•  Logging: Injected JS sends data to /log endpoint via fetch (POST JSON).

	•  Performer’s tool: A separate route (/performer) with HTML form to enter code, then displays data in real-time (use Socket.io for live updates).

	•  Data extraction: Store search_term, page_content (scraped text), interactions (JSON: {searches: [], scrolls: []}).

	•  Security/Production: Add session expiration (cron job with node-cron), rate limiting (express-rate-limit), error handling (try-catch, 404/500 pages), HTTPS support comments, input validation (e.g., Joi).

	•  Deployment-ready: Include package.json, .env for secrets (DB creds), README with setup instructions, and basic tests (Jest for unit tests on controllers).

•  Illusion maintenance: No visible redirects or clues; spectator feels like on real Wikipedia.

•  Ethical note: For personal magic performances only; respect Wikipedia TOS (no heavy scraping).

Output format:

•  Full code structure: app.js (main), config/db.js, models/session.js, controllers/proxyController.js, views/start.ejs and performer.ejs, public/js/performer.js (for client-side).

•  Include all npm installs in package.json.

•  Make it runnable: After npm install and DB setup, node app.js should work on port 3000.

•  Add comments in code for clarity.

•  Ensure product quality: Clean, modular, scalable code with no bugs.

Generate the complete project code now.




변경 track.js 

const searchInput = document.getElementById('searchInput');
const searchForm = document.getElementById('searchForm'); // Assuming your form has this ID
const sessionCode = document.getElementById('session-code').innerText;
const searchLog = document.getElementById('search-log');

// Function to add a new search term to the log
function addSearchTerm(term, isNew = false) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `/proxy/${sessionCode}/wiki/${term}`;
    a.textContent = term;
    li.appendChild(a);

    // Click event for search log items
    a.addEventListener('click', (e) => {
        e.preventDefault();
        fetch(a.href)
            .then(response => response.text())
            .then(html => {
                document.open();
                document.write(html);
                document.close();
            })
            .catch(error => console.error('Failed to load page:', error));
    });

    if (isNew) {
        searchLog.prepend(li); // Add new searches to the top
    } else {
        searchLog.appendChild(li); // Append initial terms
    }
}


// Long-polling function to get search history
(async function pollSearchTerms() {
    try {
        const response = await fetch(`/api/${sessionCode}/search-terms`);
        if (response.status === 502) {
            await pollSearchTerms();
            return;
        } else if (response.status !== 200) {
            throw new Error(response.statusText);
        }

        const data = await response.json();
        
        if(searchLog.children.length < data.terms.length){
            const newTerm = data.terms[data.terms.length -1]
            addSearchTerm(newTerm, true);
        }

        await new Promise(resolve => setTimeout(resolve, 2000));
        await pollSearchTerms();

    } catch (e) {
        console.error('Polling error:', e);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait longer on error
        await pollSearchTerms();
    }
})();


if (searchForm) {
    searchForm.addEventListener('submit', function(event) {
        // 1. Prevent the default form submission which causes a page reload/redirect
        event.preventDefault(); 
        
        const input = searchInput.value.trim();
        if (!input) return;

        // 2. Update the search term on the server
        fetch(`/api/${sessionCode}/search`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ term: input }),
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                console.log('Search term updated successfully');
                searchInput.value = ''; // Clear input
            }
        })
        .catch(error => console.error('Failed to update search term:', error));

        // 3. Fetch and render the proxied Wikipedia page
        fetch(`/proxy/${sessionCode}/wiki/${input}`)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.text(); // Get the HTML content as text
            })
            .then(html => {
                // 4. Replace the current page's content with the fetched HTML
                document.open();
                document.write(html);
                document.close();
            })
            .catch(error => console.error('Error fetching proxied content:', error));
    });
}






기존 : const sessionCode = 'SESSION_CODE_PLACEHOLDER'
async function longpollForUpdates() {
  // 가장 오래된 시각으로 초기화하여 첫 요청 시 무조건 데이터를 받도록 합니다.
  let lastModified = new Date(0).toISOString();

  while (true) {
    try {
      const res = await fetch(`/api/session/longpoll/${sessionCode}?lastModified=${lastModified}`);

      if (res.status === 204) {
        console.log('변경 없음, 즉시 재요청합니다.');
        continue; // 루프의 처음으로 돌아가 바로 다시 fetch
      }

      if (!res.ok) {
        // 404 (세션 없음) 또는 500 (서버 에러) 등
        console.error(`서버 에러 발생: ${res.status}. 5초 후 재시도합니다.`);
        await new Promise(resolve => setTimeout(resolve, 5000));
        continue;
      }

      const data = await res.json();
      if (data.success) {
        console.log('새 데이터 수신:', data.session);
        // 여기에 수신한 검색어로 UI를 업데이트하는 로직을 추가합니다.
        // 예: document.getElementById('searchResultDisplay').innerText = data.session.search_term;

        // **중요**: 다음 요청을 위해 마지막 수정 시각을 갱신합니다.
        lastModified = data.session.lastModified;
      }
    } catch (error) { // 'error' 변수를 catch 블록에 추가했습니다.
      console.error('Long-Polling 네트워크 요청 실패:', error, '5초 후 재시도합니다.');
      // 네트워크 문제일 수 있으므로 잠시 대기 후 재시도합니다.
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}


longpollForUpdates();

// 검색 폼 감지
const searchForm = document.getElementById('searchInput');
const button = document.querySelector('.pure-button')

const wikiURL = 'https://wikipedia.org/'
if (searchForm) {
button.addEventListener('click', function(e) {

  const input = searchForm.value    

  // 1. 서버에 검색어 업데이트
  fetch(`/api/session/${sessionCode}/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      search_term: input
    })
  }) 
  .then(res => res.json())
  .then(data => {
      if(data.success) {
          console.log('검색어 업데이트 성공');
          searchInput.value = ''; // 입력창 비우기
      }
  })
  .catch(error => console.error('검색어 업데이트 실패:', error));

  //2. 실제 검색어 렌더링 요청 
  fetch(`/proxy/${sessionCode}/wiki/${input}` , {
    method : 'GET'
  })

});
}




-----------------------------------------------

변경 proxy 


import axios from 'axios';
import { load } from 'cheerio';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

let trackScript = '';

const rewriteHtml = (html, code, baseUrl) => {
    if (trackScript === '') {
        console.log('Reading tracking script');
        const trackScriptPath = join('/home/user/wikitest/wiki', 'views', 'track-longpoll.js');
        try {
            trackScript = readFileSync(trackScriptPath, 'utf-8');
            console.log('Tracking script read successfully!');
        } catch (err) {
            console.error('Error reading tracking script:', err);
        }
    }

    const $ = load(html);

    // Rewrite links to point to the proxy
    $('a').each((_i, elem) => {
        const href = $(elem).attr('href');
        if (href && href.startsWith('/wiki/')) {
            $(elem).attr('href', `/proxy/${code}${href}`);
        } else if (href && href.startsWith('/')) {
            $(elem).attr('href', `/proxy/${code}/wiki${href}`);
        }
    });

    // Make resource URLs absolute
    ['img', 'script'].forEach(tag => {
        $(tag).each((_i, elem) => {
            const src = $(elem).attr('src');
            if (src) {
                try {
                    $(elem).attr('src', new URL(src, baseUrl).href);
                } catch (e) {
                    console.warn(`Invalid URL for ${tag}: ${src}`);
                }
            }
        });
    });

    $('link[rel="stylesheet"]').each((_i, elem) => {
        const href = $(elem).attr('href');
        if (href) {
            try {
                $(elem).attr('href', new URL(href, baseUrl).href);
            } catch (e) {
                console.warn(`Invalid URL for stylesheet: ${href}`);
            }
        }
    });

    // Inject the tracking script
    let modifiedHtml = $.html();
    if (trackScript) {
        const modifiedScript = trackScript.replace('SESSION_CODE_PLACEHOLDER', code);
        modifiedHtml = modifiedHtml.replace('</body>', `<script>${modifiedScript}</script></body>`);
    }

    return modifiedHtml;
};

export const proxyWiki = async (req, res) => {
    try {
        const code = req.params.code;
        const baseUrl = 'https://www.wikipedia.org/';
        const response = await axios.get(baseUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
        });

        const modifiedHtml = rewriteHtml(response.data, code, baseUrl);
        res.send(modifiedHtml);
    } catch (err) {
        console.error(err);
        res.status(500).send('ERROR');
    }
};

export const proxySearch = async (req, res) => {
    const { code, title } = req.params;
    const baseUrl = 'https://en.wikipedia.org/';
    const url = `${baseUrl}wiki/${title}`;

    try {
        const response = await axios.get(url, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
        });

        const modifiedHtml = rewriteHtml(response.data, code, baseUrl);
        res.send(modifiedHtml);
    } catch (err) {
        console.error(`Error fetching proxied content for ${title}:`, err);
        res.status(404).send(`Page not found for ${title}`);
    }
};



기존 proxy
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
                $(elem).attr('href' , `/proxy/${code}/wiki/${href}}`)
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


export const proxySearch = async (req,res) => {
    const {code , title} = req.params;
    //실제 axios를 통한 위키피디아 페이지 크롤링
    try{
        const response = await axios.get(`https://www.wikipedia.org/wiki/${title}` , {
            headers: {
                'User-Agent' : 'Mozilla/5.0'
            } ,  
        })
        const html = response.data ;
        const $ = load(html); 
        res.send($.html())
    }catch(err){
        // const timeout = setTimeout(() => {
        //     proxySearch(req,res)
        // }, 2000)
        console.log(err); 
    }


    
}