# Use a lightweight Nginx image
FROM nginx:alpine

# Copy the static web files to the Nginx serving directory
COPY . /usr/share/nginx/html

# Expose port 80
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
