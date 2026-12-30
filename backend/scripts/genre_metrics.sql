-- PostgreSQL. Confirmed queue only. Keep unknown rows in coverage and
-- skip them when measuring a run. One vote per displayed position.
WITH shown AS (
    SELECT user_id, request_id, position, shown_at,
        features->>'style_arm' AS arm,
        coalesce(features->>'ranker', algorithm_version) AS model,
        CASE WHEN (features->'style_v1'->>3)::real >= 0.65
             THEN features->'style_v1'->0->>0 END AS genre,
        (features->'style_inputs'->>4)::real AS penalty
    FROM recommendation_impressions
    WHERE visible AND surface = 'flow' AND shown_at >= now() - interval '7 days'
      AND features->>'style_arm' IS NOT NULL
), events AS (
    SELECT user_id, request_id, position,
        bool_or(event_type='dislike') AS rejected,
        bool_or(event_type='like') AS liked,
        max((metadata->>'played_ms')::bigint) FILTER (
            WHERE metadata->>'measurement'='played_ranges_v1'
              AND metadata->>'played_ms' ~ '^[0-9]{1,10}$'
        ) AS played_ms
    FROM recommendation_events
    WHERE surface='flow' AND occurred_at >= now() - interval '7 days'
    GROUP BY user_id, request_id, position
), known AS (
    SELECT *, lag(genre) OVER w AS prev1, lag(genre,2) OVER w AS prev2,
           lag(shown_at,2) OVER w AS oldest
    FROM shown WHERE genre IS NOT NULL
    WINDOW w AS (PARTITION BY user_id,arm,model ORDER BY shown_at,request_id,position)
), stats AS (
    SELECT arm,model,count(*) AS known_count,
        count(*) FILTER (WHERE shown_at-oldest < interval '2 hours') AS windows,
        count(*) FILTER (WHERE shown_at-oldest < interval '2 hours'
                         AND prev1=genre AND prev2=genre) AS triples
    FROM known GROUP BY arm,model
)
SELECT arm,model,count(DISTINCT user_id) AS users,count(*) AS visible,
       max(known_count) AS known,max(windows) AS windows,max(triples) AS triples,
       count(*) FILTER (WHERE penalty >= 0.4) AS strong_penalty,
       count(*) FILTER (WHERE penalty >= 0.4 AND rejected) AS rejected_again,
       count(*) FILTER (WHERE rejected) AS dislikes,count(*) FILTER (WHERE liked) AS likes,
       count(played_ms) AS measured,avg(played_ms) AS mean_played_ms
FROM shown LEFT JOIN events USING (user_id,request_id,position)
LEFT JOIN stats USING (arm,model) GROUP BY arm,model;
