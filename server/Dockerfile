FROM node:lts

# Dockerfile for the server ONLY! DB runs in a separate container that will be created from another image

# DON'T COPY ALL THE FILES INITIALLY!!!! FIRST COPY THE package*.json files, then run npm install and then copy the source
# Why?? => look up caching during the build process ;) (hint: saves build time as docker builds can easily be 10+ minutes and more)
COPY . .

WORKDIR /the/workdir/path

RUN echo "hello world"

RUN echo "hello its me"

CMD ["bash", "-c", "echo ... "]