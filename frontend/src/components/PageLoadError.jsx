// Ошибка запроса оставляет пользователя на выбранном экране и даёт повторить
// действие. «Назад» остаётся обычной кнопкой в оболочке экрана.
import './PageLoadError.css'

function PageLoadError({ title, hint = 'Попробуйте загрузить страницу ещё раз.', onRetry, retryLabel = 'Повторить' }) {
  return (
    <div className="page-container">
      <div className="empty-playlist page-load-error" role="alert">
        <h2>{title}</h2>
        <p>{hint}</p>
        {onRetry && <button type="button" className="btn btn--primary" onClick={onRetry}>{retryLabel}</button>}
      </div>
    </div>
  )
}

export default PageLoadError
