const sessionCode = 'SESSION_CODE_PLACEHOLDER'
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
  e.preventDefault()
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
  window.location.href = `https://3000-firebase-wikitest-1770039488654.cluster-owzhzna3l5cj6tredjpnwucna4.cloudworkstations.dev/proxy/${sessionCode}/wiki/${encodeURIComponent(input)}`;

});
}
