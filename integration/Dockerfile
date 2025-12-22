FROM golang:1.25-alpine AS build

WORKDIR /app

COPY ./src/go.mod ./

RUN go mod download

COPY ./src/ ./

RUN CGO_ENABLED=0 GOOS=linux go build -o /integration .

FROM alpine:latest

COPY --from=build /integration /integration

CMD [ "/integration" ]