set -eu
umask 077

S3_ACCESS_KEY_FILE="${S3_ACCESS_KEY_FILE:-/run/secrets/s3_access_key}"
S3_SECRET_KEY_FILE="${S3_SECRET_KEY_FILE:-/run/secrets/s3_secret_key}"

for file in "$S3_ACCESS_KEY_FILE" "$S3_SECRET_KEY_FILE"; do
  if [ ! -r "$file" ] || [ ! -s "$file" ]; then
    echo "S3 secret file missing or empty" >&2
    exit 1
  fi
done

S3_ACCESS_KEY="$(cat "$S3_ACCESS_KEY_FILE")"
S3_SECRET_KEY="$(cat "$S3_SECRET_KEY_FILE")"

for value in "$S3_ACCESS_KEY" "$S3_SECRET_KEY" "$S3_BUCKET_NAME"; do
    case "$value" in ''|*[!a-zA-Z0-9._-]*) echo "Use URL-safe storage credentials and bucket name" >&2; exit 1;; esac
done
rm -f /tmp/ready
cat >/tmp/s3.json <<JSON
{"identities":[{"name":"video-app","credentials":[{"accessKey":"$S3_ACCESS_KEY","secretKey":"$S3_SECRET_KEY"}],"actions":["Read:$S3_BUCKET_NAME","Write:$S3_BUCKET_NAME","List:$S3_BUCKET_NAME"]}]}
JSON
unset S3_ACCESS_KEY S3_SECRET_KEY
weed server -ip=seaweedfs -ip.bind=0.0.0.0 -dir=/data -s3 -s3.config=/tmp/s3.json -volume.max=0 &
pid=$!
trap 'kill -TERM "$pid"; wait "$pid"' TERM INT
until wget -qO- http://localhost:8888/ >/dev/null; do kill -0 "$pid"; sleep 1; done
if ! wget -qO- "http://localhost:8888/buckets/$S3_BUCKET_NAME/" >/dev/null; then
    echo "s3.bucket.create -name $S3_BUCKET_NAME" | weed shell -master=localhost:9333
fi
wget -qO- "http://localhost:8888/buckets/$S3_BUCKET_NAME/" >/dev/null
touch /tmp/ready
wait "$pid"
