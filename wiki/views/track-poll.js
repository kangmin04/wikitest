const sessionCode = 'SESSION_CODE_PLACEHOLDER'

function pollForUpdates() {
  fetch(`/api/session/${sessionCode}`)
      .then(response => {
          if (!response.ok) {
              throw new Error('Network response was not ok');
          }
          return response.json();
      })
      .then(data => {
          if (data.success) {
              console.log('검색어 :', data.session[search_term]);
       
          }
      })
      .catch(error => console.error('폴링 에러:', error))
      .finally(() => {
          // 성공하든 실패하든 3초 후에 다시 폴링을 시도합니다.
          setTimeout(pollForUpdates, 5000);
          
      });
}


pollForUpdates();

// 검색 폼 감지
const searchForm = document.getElementById('searchInput');
const button = document.querySelector('.pure-button')
if (searchForm) {
button.addEventListener('click', function(e) {
const input = searchForm.value
console.log('input:' , input)
alert('검색어:' , input)

  console.log('검색어:', input);
  
  // 서버에 전송
  fetch('/api/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: sessionCode,
      type: 'search',
      data: { search_term: input}
    })
  });

});
}

// 스크롤 추적
// let lastScroll = 0;
// window.addEventListener('scroll', function() {
//   const scrollPos = window.pageYOffset;
//   const scrollPercent = (scrollPos / document.body.scrollHeight * 100).toFixed(1);

//   if (Math.abs(scrollPos - lastScroll) > 200) {
//     console.log('스크롤:', scrollPercent + '%');
//     lastScroll = scrollPos;

//     fetch('/api/log', {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({
//         code: sessionCode,
//         type: 'scroll',
//         data: { position: scrollPos, percent: scrollPercent }
//       })
//     });
//   }
// });
